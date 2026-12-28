import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest


class StartupTests(unittest.TestCase):
    def test_schema_and_export(self):
        root = Path(__file__).resolve().parents[1]
        with tempfile.TemporaryDirectory() as work:
            shutil.copy(root / "wow_versions.json", work)
            state = Path(work) / "state"
            state.mkdir()
            subprocess.run([sys.executable, "-c", """
from app import app, export_opcode_packets
from database import save_config
from routers.corrupt_repair import save_corrupt_list
from routers.notifications_routes import UPLOADERS_FILE
from routers.private_data import save_json
download = app.openapi()["paths"]["/api/download/{file_id}"]["get"]
assert [p["name"] for p in download["parameters"]] == ["file_id"]
assert download["parameters"][0]["in"] == "path"
assert export_opcode_packets(opcode="EXAMPLE").status_code == 200
save_config("", "captures", "temp")
save_corrupt_list([])
save_json(UPLOADERS_FILE, {})
"""], check=True, timeout=30, cwd=work, env=dict(os.environ, WPP_STATE_DIR=str(state), PYTHONPATH=str(root)))
            for name in ("sniffs.db", "config.json", "corrupt_sniffs.json", "data/sniff_uploaders.json"):
                self.assertTrue((state / name).is_file(), name)
                self.assertFalse((Path(work) / name).exists(), name)
