import unittest
from test_access_accounts import run_in_app


class LibraryTests(unittest.TestCase):
    def test_native_path_pickers_and_cancel(self):
        run_in_app(r"""
import sys
from unittest.mock import Mock
tk = Mock()
with client() as owner, patch.dict(sys.modules, {"tkinter": tk}):
    owner.post("/api/auth/setup", json=account("first")).raise_for_status()
    for route, picker in [("file", tk.filedialog.askopenfilename), ("folder", tk.filedialog.askdirectory)]:
        path = os.path.abspath("library").replace("\\", "/") + "/./sample"
        picker.side_effect = [path, ""]
        assert owner.get("/api/browse-" + route).json()["path"] == os.path.normpath(path)
        assert owner.get("/api/browse-" + route).json()["path"] == ""
    assert ("All files", "*") in tk.filedialog.askopenfilename.call_args.kwargs["filetypes"]
    assert tk.Tk.return_value.destroy.call_count == 4
""")

    def test_configured_root_alias_preserves_relative_import_paths(self):
        run_in_app(r"""
from pathlib import Path
from database import save_config
root = Path("library").resolve()
(root / "folder").mkdir(parents=True)
(root / "folder" / "sample.txt").touch()
alias = Path("alias").absolute()
try:
    alias.symlink_to(root, target_is_directory=True)
except OSError:
    if os.name != "nt":
        raise
    alias = root  # Non-admin Windows installations may not permit symlinks.
with client() as owner:
    owner.post("/api/auth/setup", json=account("first")).raise_for_status()
    assert owner.get("/api/local-sniffs").json()["files"] == []
    assert owner.post("/api/parse-all").status_code == 400
    save_config("", str(alias), str(Path("temp").resolve()))
    folder, = owner.get("/api/local-sniffs").json()["folders"]
    assert folder["rel_path"] == "folder", folder
    entry, = owner.get("/api/local-sniffs", params={"subpath":"folder"}).json()["files"]
    expected = os.path.join("folder", "sample.txt")
    assert entry["filename"] == expected, entry
    with patch("routers.parse_routes.parse_selected_items", return_value={}) as batch:
        owner.post("/api/parse-all", params={"subpath":"folder"}).raise_for_status()
        assert batch.call_args.args[0].paths == [expected]
""")

    def test_settings_member_download_and_export(self):
        run_in_app(r"""
from pathlib import Path
import zipfile
root = Path("library").resolve()
root.mkdir()
tmp = Path("work").resolve()
settings = dict(wpp_path="", sniffs_dir=str(root), temp_dir=str(tmp), workers=1)
with client() as owner:
    assert owner.post("/api/auth/setup", json=account("first")).status_code == 200
    assert owner.post("/api/settings", json={**settings, "workers":0}).status_code == 422
    from routers.library import capture_upload, library_change
    with capture_upload():
        assert owner.post("/api/settings", json=settings).status_code == 409
    with library_change():
        assert owner.post("/api/settings", json=settings).status_code == 409
        assert owner.post("/api/parse",params={"filename":"one.txt"}).status_code == 409
    assert owner.post("/api/settings", json={**settings, "temp_dir": str(root / "nested")}).status_code == 422
    assert not (root / "nested").exists()
    assert owner.post("/api/settings", json=settings).status_code == 200
    actual = owner.get("/api/settings").json()
    assert tmp.is_dir() and not actual["full_text_index"] and not actual["auto_delete_verified"]
    sample = b"ServerToClient: SMSG_TEST (0x10) Time: 01/01/2020 00:00:00 Number: 1\n"
    (root / "loose.txt").write_bytes(sample + b"loose")
    other = Path("other").resolve()
    other.mkdir()
    assert owner.post("/api/settings", json={**settings, "sniffs_dir":str(other)}).status_code == 409
    with zipfile.ZipFile(root / "two.zip","w") as archive:
        for key in ["left","right"]:
            archive.writestr(key + "/member.txt", sample + key.encode())
    files = owner.get("/api/local-sniffs").json()["files"]
    assert {f["filename"] for f in files} == {"loose.txt", "two.zip"}
    assert owner.get("/api/local-sniffs",params={"subpath":".."}).status_code == 400
    assert owner.post("/api/parse",params={"filename":"two.zip"}).status_code == 200
    rows = owner.get("/api/search-files").json()["files"]
    assert len(rows)==2
    assert owner.post("/api/settings", json={**settings,"sniffs_dir":str(other)}).status_code == 409
    assert owner.post("/api/settings", json={**settings,"sniffs_dir":str(root)+"/."}).status_code == 200
    assert Path(owner.get("/api/settings").json()["sniffs_dir"]).resolve() == root
    for row in rows:
        key = row["filename"].split(" -> ")[1].split("/")[0]
        content = owner.get("/api/download/"+str(row["id"]))
        assert content.content == sample + key.encode()
        ranged = owner.get("/api/download/"+str(row["id"]), headers={"Range":"bytes=99999-"})
        assert ranged.status_code == 416
        assert not list(tmp.glob("download_*"))
        export = owner.get("/api/export-opcode",params={"file_id":row["id"],"opcode":"SMSG_TEST"})
        assert export.status_code == 200 and key in export.text
    with patch("routers.search_routes.MAX_PACKET_BYTES", 2):
        assert owner.get("/api/packets",params={"file_id":rows[0]["id"]}).status_code == 413
    with patch("routers.search_routes.MAX_PACKET_BYTES", 300):
        limited = owner.get("/api/export-opcode",params={"file_id":rows[0]["id"]})
        assert "size limit" in limited.text and "Packets exported: 0" in limited.text
    assert owner.get("/api/download/9999").status_code == 404
""")
