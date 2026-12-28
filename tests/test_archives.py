import gzip
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch

import py7zr
from fastapi import HTTPException

from parsers import archives
from paths import within_root


class ArchiveTests(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.root = Path(work.name).resolve()
        self.out = self.root / "work"
        self.out.mkdir()

    def test_paths(self):
        self.assertEqual(within_root(str(self.root), r"a\b.pkt"), str(self.root / "a/b.pkt"))
        for invalid in ("../other", "x/../../file", "/outside", "C:\\test", "", "nul.pkt"):
            with self.subTest(invalid), self.assertRaises(HTTPException):
                within_root(str(self.root), invalid)

    def test_nested_names_and_total_size(self):
        source = self.root / "test.zip"
        data = gzip.compress(b"hello")
        with zipfile.ZipFile(source, "w") as z:
            z.writestr("inner.txt.gz", data)
            z.writestr("sibling/inner.txt", b"other")
        files = archives.extract_all_nested(source, self.out)
        self.assertEqual([Path(f).relative_to(self.out).as_posix() for f in files],
                         ["step_0/inner.txt.gz.contents/inner.txt", "step_0/sibling/inner.txt"])
        for key, value in (("MAX_EXPANDED", len(data) + 9), ("MAX_MEMBERS", 2)):
            target = self.root / key
            target.mkdir()
            with patch.object(archives, key, value), self.assertRaises(HTTPException) as error:
                archives.extract_all_nested(source, target)
            self.assertEqual(error.exception.status_code, 413)

    def test_seven_zip(self):
        source = self.root / "test.7z"
        with py7zr.SevenZipFile(source, "w") as archive:
            archive.writestr(b"hello", "directory/sample.pkt")
        files = archives.extract_all_nested(source, self.out)
        self.assertEqual([Path(f).read_bytes() for f in files], [b"hello"])

    def test_link_entries_and_corruption_stop_extraction(self):
        source = self.root / "test.zip"
        member = zipfile.ZipInfo("link")
        member.external_attr = 0o120777 << 16
        with zipfile.ZipFile(source, "w") as archive:
            archive.writestr(member, b"ignored")
        with self.assertRaises(HTTPException):
            archives.extract_all_nested(source, self.out)
        source.write_bytes(b"broken")
        with self.assertRaises(HTTPException):
            archives.extract_all_nested(source, self.root)
