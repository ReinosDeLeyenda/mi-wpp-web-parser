import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest


class UploadTests(unittest.TestCase):
    def test_formats_limits_and_isolation(self):
        root = Path(__file__).resolve().parents[1]
        with tempfile.TemporaryDirectory() as work:
            shutil.copy(root / "wow_versions.json", work)
            subprocess.run([sys.executable, "-c", r"""
import io, sqlite3, zipfile
from pathlib import Path
from unittest.mock import patch
from fastapi.testclient import TestClient
from app import app
from database import save_config
from parsers.archives import extract_all_nested
from routers import upload_routes
library = Path("sniffs").resolve()
library.mkdir()
save_config("", str(library), str(Path("temp").resolve()))
data = b"ServerToClient: SMSG_TEST (0x10) Time: 01/01/2020 00:00:00.000 Number: 1\nSpellID: 12\n"
with TestClient(app, base_url="http://127.0.0.1", client=("127.0.0.1", 50000)) as client:
    def upload(name, content, folder=""):
        r = client.post("/api/upload-sniffs", files={"files": (name,content)}, data={"target_subdir": folder})
        assert r.status_code == 200, r.text
        return r.json()["results"][0]
    first = upload("one.txt", data * 100)
    assert first["packets"] == 100 and first["status"] == "accepted", first
    assert not list(Path("temp").iterdir())
    assert upload("short.txt", data * 99)["status"] == "rejected"
    assert upload("other.txt", data * 100, "../test")["status"] == "rejected"
    with patch.object(upload_routes, "SEVEN_ZIP_EXE", ""):
        second = upload("one.txt", data * 101)
    assert first["saved_as"] != second["saved_as"]
    for idx, result in enumerate([first,second]):
        w = Path("out"+str(idx)); w.mkdir()
        files = extract_all_nested(library / result["saved_as"][0], w)
        assert Path(files[0]).read_bytes() == data * (100 + idx)
    with patch.object(upload_routes, "MAX_UPLOAD", 20):
        assert client.post("/api/upload-sniffs", files={"files":("sample.txt",data)}).status_code == 413
    aw = b"Time: 12345;OpcodeValue: 10;Packet: 0102\n"
    assert upload("test.awps", aw*100)["packets"] == 100
    with patch("parsers.awps_converter.MAX_AWPS_LINE", 30):
        assert upload("oversized.awps", aw*100)["status"] == "rejected"
    invalid = aw.replace(b"12345", b"9" * 32)
    assert upload("invalid.awps", invalid * 100)["status"] == "rejected"
    assert upload("ignored.txt", data.replace(b"SMSG_TEST", b"CMSG_MOVE_HEARTBEAT") * 100)["status"] == "rejected"
    db = sqlite3.connect("sample.db")
    db.execute("CREATE TABLE packets (id INTEGER PRIMARY KEY, opcode TEXT, payload TEXT)")
    db.executemany("INSERT INTO packets(opcode, payload) VALUES ('SMSG_TEST',?)", [(str(i),) for i in range(100)])
    db.commit(); db.close()
    assert upload("test.sqlite", Path("sample.db").read_bytes())["packets"] == 100
    db = sqlite3.connect("sample.db")
    assert db.execute("PRAGMA journal_mode=WAL").fetchone()[0] == "wal"
    db.execute("INSERT INTO packets(opcode, payload) VALUES ('SMSG_TEST','pending')")
    db.commit()
    snapshot = Path("sample.db").read_bytes()
    wal = Path("sample.db-wal").read_bytes()
    z = io.BytesIO()
    with zipfile.ZipFile(z, "w") as bundle:
        bundle.writestr("nested/test.sqlite", snapshot)
        bundle.writestr("nested/test.sqlite-wal", wal)
        bundle.writestr("valid.txt", data * 100)
    before = list(library.rglob("*.7z"))
    blocked = upload("live.zip", z.getvalue())
    assert blocked["status"] == "rejected" and "sidecar" in blocked["reason"], blocked
    files = [("files", ("test.sqlite", snapshot)), ("files", ("test.sqlite-wal", wal))]
    blocked = client.post("/api/upload-sniffs", files=files).json()["results"]
    assert all(r["status"] == "rejected" and "sidecar" in r["reason"] for r in blocked), blocked
    assert list(library.rglob("*.7z")) == before
    db.close()
    assert upload("closed.sqlite", Path("sample.db").read_bytes())["packets"] == 101
    z = io.BytesIO()
    with zipfile.ZipFile(z, "w") as bundle:
        bundle.writestr("one/valid.txt", data * 100)
        bundle.writestr("readme.txt", "unrelated")
    clean = upload("bundle.zip", z.getvalue())
    assert clean["skipped"] == 1 and clean["saved_as"][0].endswith(".7z"), clean
    z = io.BytesIO()
    with zipfile.ZipFile(z, "w") as bundle:
        bundle.writestr("one.txt", data * 101)
        bundle.writestr("two.txt", data * 102)
        bundle.writestr("z/three.txt", data * 103)
        bundle.writestr("skip.txt", "unrelated")
    real_publish = upload_routes._publish
    def fail_second(source, folder, name):
        if name == "two.7z":
            raise OSError("simulated disk full")
        return real_publish(source, folder, name)
    events = {"events":{"on_upload":True, "auto_parse_on_upload":True}}
    with (patch.object(upload_routes, "_publish", side_effect=fail_second),
          patch.object(upload_routes.log, "exception") as logged,
          patch("parser_engine.process_single_entry") as indexed,
          patch.object(upload_routes, "record_sniff_uploader") as recorded,
          patch.object(upload_routes, "load_notif_config", return_value=events),
          patch.object(upload_routes, "notify_event", side_effect=RuntimeError("offline")) as notified):
        partially_saved = upload("partial.zip", z.getvalue())
        assert logged.call_count == 2
        assert partially_saved["status"] == "partial" and partially_saved["packets"] == 101, partially_saved
        assert partially_saved["skipped"] == 1 and partially_saved["not_saved"] == ["two.txt", "z/three.txt"]
        [published] = partially_saved["saved_as"]
        assert (library / published).is_file() and not list(library.rglob("two*.7z"))
        recorded.assert_called_once_with(published, "Guest")
        indexed.assert_called_once_with(published, "", str(library), str(Path("temp").resolve()))
        assert "101" in notified.call_args.args[2] and "two.7z" not in notified.call_args.args[2]
        assert not list(Path("temp").iterdir())
    with (patch.object(upload_routes, "_publish", side_effect=OSError("storage unavailable")),
          patch.object(upload_routes.log, "exception")):
        assert upload("failed.zip", z.getvalue())["status"] == "rejected"
"""], check=True, timeout=45, cwd=work,
                           env=dict(os.environ, WPP_STATE_DIR="", PYTHONPATH=str(root), WPP_MODE="local",
                                    WPP_ORIGIN="", WPP_TRUSTED_PROXIES=""))
