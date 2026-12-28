from fastapi import HTTPException

import test_index_sources as fixtures
from routers import junk_cleaner as junk


class CleanupTests(fixtures.IndexFixture):
    def test_cleanup_keeps_sqlite_databases_and_sidecars_together(self):
        for suffix, journal in [(".sqlite", "-wal"), (".db", "-shm"), (".sqlite3", "-journal")]:
            with self.subTest(suffix=suffix, journal=journal):
                source = self.root / ("session_log" + suffix)
                sidecar = self.root / (source.name + journal)
                source.write_bytes(b"main database")
                sidecar.write_bytes(b"pending changes")
                self.assertEqual(junk.scan_junk_files()["files"], [])
                reviewed = junk.ReviewedFile(rel_path=sidecar.name, version=junk._version(sidecar.stat()))
                result = junk.delete_junk_files(junk.CleanupRequest(files=[reviewed]))
                self.assertEqual(result["skipped"], [sidecar.name])
                for path in (source, sidecar):
                    with self.assertRaises(HTTPException) as error:
                        junk.quarantine(str(self.root), path.name)
                    self.assertEqual(error.exception.status_code, 409)
                self.assertEqual(source.read_bytes(), b"main database")
                self.assertEqual(sidecar.read_bytes(), b"pending changes")
        self.assertEqual(junk.list_quarantine()["files"], [])

    def test_reviewed_selection_and_restore(self):
        for i in range(302):
            (self.root / f"{i}.jpg").write_bytes(b"sample")
        (self.root / "session_log.pkt").write_bytes(b"capture")
        files = junk.scan_junk_files()["files"]
        self.assertEqual(len(files), 302)
        changed = self.root / files[1]["rel_path"]
        changed.write_bytes(b"new contents")
        later = self.root / "later.jpg"
        later.touch()
        result = junk.delete_junk_files(junk.CleanupRequest(files=files[:2]))
        self.assertEqual(result["skipped"], [changed.name])
        self.assertTrue(later.exists() and changed.exists())
        self.assertEqual(len(junk.scan_junk_files()["files"]), 302)
        entry, = junk.list_quarantine()["files"]
        path = self.root / entry["rel_path"]
        self.assertFalse(path.exists())
        request = junk.RestoreRequest(id=entry["id"])
        path.write_bytes(b"changed")
        with self.assertRaises(HTTPException):
            junk.restore_file(request)
        self.assertEqual(path.read_bytes(), b"changed")
        path.unlink()
        junk.restore_file(request)
        self.assertEqual(path.read_bytes(), b"sample")
        self.assertFalse(junk.list_quarantine()["files"])

    def test_only_exact_duplicates_can_be_quarantined(self):
        from test_access_accounts import run_in_app
        run_in_app(r"""
from database import save_config
from pathlib import Path
library = Path("captures").resolve()
library.mkdir()
save_config("", str(library), str(Path("temp").resolve()))
with client() as owner:
    assert owner.post('/api/auth/setup',json=account('first')).status_code == 200
    for name, tag in [("a.txt","x"), ("b.txt","x"), ("c.txt","y")]:
        (library / name).write_text("ServerToClient: SMSG_TEST (0x10) Time: 01/01/2020 00:00:00 Number: 1\n"+tag)
        assert owner.post("/api/parse",params={"filename": name}).status_code == 200
    groups = owner.get("/api/duplicates").json()["groups"]
    assert [g["kind"] for g in groups] == ["exact","probable"], groups
    def remove(g):
        return owner.post("/api/delete-files-batch",json={"file_ids":[g["duplicates"][0]["id"]],"delete_disk_files":True})
    duplicate_id = groups[0]["duplicates"][0]["id"]
    disk_only = owner.post("/api/delete-files-batch",json={"file_ids":[duplicate_id],
                           "delete_db":False, "delete_disk_files":True})
    assert disk_only.status_code == 400
    assert owner.get("/api/download/" + str(duplicate_id)).is_success
    assert remove(groups[1]).status_code == 409
    assert len(list(library.glob("*.txt"))) == 3
    with patch("routers.parse_routes.check_quarantined_copy", side_effect=RuntimeError("interrupted")):
        try:
            remove(groups[0])
        except RuntimeError:
            pass
        assert len(list(library.glob("*.txt"))) == 3
        assert not owner.get("/api/quarantine").json()["files"]
    assert len(remove(groups[0]).json()["quarantined"]) == 1
    assert len(list(library.glob("*.txt"))) == 2
    item, = owner.get("/api/quarantine").json()["files"]
    assert owner.post("/api/restore-file",json={"id":item["id"]}).status_code == 200
    assert len(list(library.glob("*.txt"))) == 3
""")
