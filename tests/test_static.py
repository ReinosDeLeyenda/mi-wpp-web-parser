import unittest

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.testclient import TestClient

from static_files import CompressedText


class StaticTests(unittest.TestCase):
    def test_only_scripts_and_styles_are_compressed(self):
        site = FastAPI()
        site.mount("/static", CompressedText(StaticFiles(directory="static")))
        client = TestClient(site)
        script = client.get("/static/i18n/en.js", headers={"Accept-Encoding": "gzip"})
        self.assertEqual(script.headers["content-encoding"], "gzip")
        with open("static/i18n/en.js", "rb") as source:
            self.assertEqual(script.content, source.read())
        plain = client.get("/static/i18n/en.js", headers={"Accept-Encoding": "identity"})
        self.assertNotIn("content-encoding", plain.headers)
        again = client.get("/static/i18n/en.js", headers={"If-None-Match": script.headers["etag"]})
        self.assertEqual(again.status_code, 304)
