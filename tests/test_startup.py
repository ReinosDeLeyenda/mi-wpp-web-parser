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
            subprocess.run([sys.executable, "-c", """
from app import app, export_opcode_packets
download = app.openapi()["paths"]["/api/download/{file_id}"]["get"]
assert [p["name"] for p in download["parameters"]] == ["file_id"]
assert download["parameters"][0]["in"] == "path"
assert export_opcode_packets(opcode="EXAMPLE").status_code == 200
"""], check=True, timeout=30, cwd=work, env=dict(os.environ, PYTHONPATH=str(root)))
