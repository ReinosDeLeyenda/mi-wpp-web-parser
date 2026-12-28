import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

from starlette.requests import Request

from access import ADMIN, GUEST, OWNER, PERMISSIONS, USER, request_origin
from audit_logger import extract_client_ip, _lookup_ip_geo


def make_request(peer, host, **headers):
    values = {"host": host, **headers}
    return Request({"type": "http", "scheme": "http", "client": (peer, 1234), "path": "/",
                    "headers": [(k.encode(), v.encode()) for k, v in values.items()]})


class PolicyTests(unittest.TestCase):
    def test_deployment_boundary(self):
        local = make_request("127.0.0.1", "127.0.0.1:8000")
        remote = make_request("192.168.5.2", "192.168.5.1")
        proxied = make_request("10.0.0.1", "example.org",
                               **{"x-forwarded-for": "198.51.100.1", "x-forwarded-proto": "https"})
        with patch.dict(os.environ, {}, clear=True):
            self.assertEqual(request_origin(local), "http://127.0.0.1:8000")
            self.assertIsNone(request_origin(remote))
            self.assertIsNone(request_origin(make_request("127.0.0.1", "localhost",
                                                         **{"x-forwarded-for": "10.0.0.1"})))
            self.assertIsNone(request_origin(make_request("127.0.0.1", "example.org")))
            os.environ["WPP_MODE"] = "private"
            self.assertEqual(request_origin(remote), "http://192.168.5.1")
            os.environ.update(WPP_MODE="public", WPP_ORIGIN="https://example.org")
            self.assertIsNone(request_origin(proxied))
            self.assertEqual(extract_client_ip(proxied), "10.0.0.1")
            os.environ["WPP_TRUSTED_PROXIES"] = "10.0.0.0/24"
            self.assertEqual(extract_client_ip(proxied), "198.51.100.1")
            self.assertEqual(request_origin(proxied), "https://example.org")
            self.assertEqual(_lookup_ip_geo("8.8.8.8"), ("Disabled", "", ""))

    def test_minimum_roles(self):
        self.assertEqual(PERMISSIONS["POST", "/api/upload-sniffs"], GUEST)
        self.assertEqual(PERMISSIONS["GET", "/api/download/{file_id}"], USER)
        for path in ["parse", "repair-corrupt", "delete-files-batch", "delete-junk-files"]:
            self.assertEqual(PERMISSIONS["POST", "/api/" + path], ADMIN)
        for path in ["settings", "notifications", "shutdown", "graceful-shutdown"]:
            self.assertEqual(PERMISSIONS["POST", "/api/" + path], OWNER)

    def test_all_routes_classified_and_guarded(self):
        root = Path(__file__).resolve().parents[1]
        with tempfile.TemporaryDirectory() as work:
            shutil.copy(root / "wow_versions.json", work)
            subprocess.run([sys.executable, "-c", """
from fastapi.testclient import TestClient
from app import app
from access import PERMISSIONS
for path, verbs in app.openapi()["paths"].items():
    for verb in verbs:
        assert (verb.upper(), path) in PERMISSIONS, (verb, path)
with TestClient(app, base_url="http://127.0.0.1", client=("127.0.0.1", 50000)) as c:
    assert c.get("/api/auth/status").status_code == 200
    assert c.get("/favicon.ico").status_code == 204
    assert c.get("/api/settings").status_code == 401
    assert c.get("/api/download/1").status_code == 401
    assert c.get("/search", follow_redirects=False).headers["location"] == "/?login=1"
    assert c.get("/api/settings/").status_code == 401
    for path in ["/static/programs/file", "/static/PROGRAMS/file", "/static/programs./file"]:
        assert c.get(path).status_code == 404
    assert c.post("/api/auth/logout", headers={"Origin":"https://example.org"}).status_code == 403
"""], check=True, timeout=20, cwd=work,
                           env=dict(os.environ, WPP_STATE_DIR="", PYTHONPATH=str(root), WPP_MODE="local",
                                    WPP_ORIGIN="", WPP_TRUSTED_PROXIES=""))
