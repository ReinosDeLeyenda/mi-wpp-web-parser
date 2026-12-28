import unittest

from test_access_accounts import run_in_app


class RepairTests(unittest.TestCase):
    def test_repair_and_error_review(self):
        run_in_app(r"""
import struct, zipfile
from pathlib import Path
from database import save_config
from parsers.awps_converter import convert_awps_to_pkt
root = Path("library").resolve()
folder = root / "V1"
folder.mkdir(parents=True)
temp = Path("work").resolve()
save_config("", str(root), str(temp))
Path("sample.awps").write_text("Time: 12345;OpcodeValue: 10;Packet: 0102\n")
source = folder / "broken.pkt"
convert_awps_to_pkt("sample.awps", str(source))
valid = source.read_bytes()
source.write_bytes(valid + b"truncated")
fixed = folder / "broken_fixed.pkt"
fixed.write_bytes(b"existing")
with client() as owner:
    owner.post("/api/auth/setup",json=account("first"))
    def repair(path):
        return owner.post("/api/repair-corrupt",json={"rel_path":path,"delete_original":True})
    assert repair("V1/broken.pkt").status_code == 409 and fixed.read_bytes() == b"existing"
    fixed.unlink()
    with patch("parser_engine.process_single_entry", side_effect=[ValueError(),1]):
        response = repair("V1/broken.pkt")
        assert response.json()["quarantined"],response.text
        assert fixed.stat().st_size == len(valid) and not source.exists()
        assert struct.unpack("<I",fixed.read_bytes()[6:10])[0] == 69876
        assert owner.post("/api/restore-file",json={"id":response.json()["quarantined"]}).is_success
        assert source.read_bytes() == valid + b"truncated"
    from fastapi import HTTPException
    (folder / "again.pkt").write_bytes(valid)
    with patch("parser_engine.process_single_entry", side_effect=HTTPException(422, "Unsupported")):
        assert repair("V1/again.pkt").status_code == 422
        assert (folder / "again.pkt").read_bytes() == valid
        assert (folder / "again_fixed.pkt").read_bytes()[6:10] == valid[6:10]
    with zipfile.ZipFile(root / "pair.zip","w") as z:
        z.writestr("left/a.pkt", valid)
        z.writestr("right/a.pkt", b"bad header")
    from parsers.txt_pkt_handler import run_wpp_decodifier
    import subprocess
    test_pkt = Path("test.pkt")
    test_pkt.write_bytes(valid)
    with patch("parsers.txt_pkt_handler._run_wpp_safe", return_value=subprocess.CompletedProcess([],1,"SniffFile.cs","")):
        try:
            run_wpp_decodifier(str(test_pkt), "pair.zip -> left/a.pkt", "sample.awps")
        except HTTPException as exc:
            assert exc.status_code == 422
    assert owner.get("/api/corrupt-sniffs").json()["items"][0]["rel_path"] == "pair.zip -> left/a.pkt"
    assert repair("pair.zip -> left/a.pkt").status_code == 409
    with patch("parser_engine.process_single_entry",return_value=1):
        response = owner.post("/api/repair-corrupt",json={"rel_path":"pair.zip -> right/a.pkt"})
        assert response.status_code == 422 and (root / "pair.zip").exists()
    (root / "photo.jpg").write_bytes(b"image")
    assert owner.post("/api/diagnose-sniff",json={"rel_path":"photo.jpg"}).json()["media_type"] == "image"
    assert not list(temp.iterdir())
    with closing(get_db()) as conn, conn:
        conn.executemany("INSERT INTO parse_stats(filename,status) VALUES (?,?)",
                         [("b_d.pkt","error"),("bad.pkt","error"),("good.pkt","ok")])
    (root / "b_d.pkt").write_bytes(valid)
    def clear(path):
        return owner.post("/api/delete-error-sniff",json={"rel_path":path,"delete_disk":True})
    assert clear("good.pkt").status_code == 409
    assert clear("b_d.pkt").json()["quarantined"]
    assert clear("b_d.pkt").status_code == 409
    with closing(get_db()) as conn:
        assert conn.execute("SELECT count(*) FROM parse_stats").fetchone()[0] == 2
""")
