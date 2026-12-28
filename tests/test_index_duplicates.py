import os
import zipfile

from fastapi import HTTPException

from routers import search_routes
import test_index_sources as fixtures


class DuplicateTests(fixtures.IndexFixture):
    def test_byte_difference_and_recheck(self):
        for name, tag in (("a.txt", "A"), ("b.txt", "A"), ("c.txt", "B")):
            (self.root / name).write_text(fixtures.packet_text(tag, 100), encoding="utf8")
            self.parse(name)
        result = search_routes.find_duplicate_sniffs()
        self.assertEqual(result["total_redundant"], 1)
        self.assertEqual(result["total_probable"], 1)
        exact, probable = result["groups"]
        self.assertEqual(exact["kind"], "exact")
        self.assertTrue(exact["verified"])
        self.assertEqual(probable["kind"], "probable")
        self.assertFalse(probable["verified"])

        a, b, c = (self.files()[name + ".txt"] for name in "abc")
        candidate = search_routes.verify_duplicate_deletion([b])[b]
        self.assertEqual(search_routes.recheck_duplicate(str(self.root), candidate), str((self.root / "b.txt").resolve()))
        for selection in ([a, b], [b, c], [c], [999], []):
            with self.assertRaises(HTTPException):
                search_routes.verify_duplicate_deletion(selection)

        (self.root / "b.txt").write_text(fixtures.packet_text("C", 100), encoding="utf8")
        with self.assertRaises(HTTPException):
            search_routes.verify_duplicate_deletion([b])
        self.assertEqual(search_routes.find_duplicate_sniffs()["total_redundant"], 0)

    def test_missing_keeper_aborts_quarantine(self):
        for name in ("a.txt", "b.txt"):
            (self.root / name).write_text(fixtures.packet_text("A"), encoding="utf8")
            self.parse(name)
        selected = self.files()["a.txt"]
        result = search_routes.verify_duplicate_deletion([selected])
        (self.root / "b.txt").unlink()
        with self.assertRaises(HTTPException):
            search_routes.recheck_duplicate(str(self.root), result[selected])

    def test_archive_members_are_never_independent_files(self):
        with zipfile.ZipFile(self.root / "group.zip", "w") as zf:
            for name in ("a.txt", "b.txt"):
                zf.writestr(name, fixtures.packet_text("A"))
        self.parse("group.zip")
        self.assertEqual(search_routes.find_duplicate_sniffs()["total_redundant"], 0)
        with self.assertRaises(HTTPException):
            search_routes.verify_duplicate_deletion([next(iter(self.files().values()))])

    def test_links_are_never_independent_backups(self):
        (self.root / "one.txt").write_text(fixtures.packet_text("A"), encoding="utf8")
        os.link(self.root / "one.txt", self.root / "two.txt")
        self.parse("one.txt")
        self.parse("two.txt")
        self.assertEqual(search_routes.find_duplicate_sniffs()["total_redundant"], 0)
