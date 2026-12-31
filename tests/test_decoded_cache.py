import os
from pathlib import Path
from unittest.mock import patch
import zipfile

from fastapi import HTTPException

import parser_engine as engine
from routers import junk_cleaner
import test_index_sources as fixtures


class DecodedCacheTests(fixtures.IndexFixture):
    def setUp(self):
        super().setUp()
        decoder = patch.object(engine, "run_wpp_decodifier", side_effect=self.decode)
        self.decoder = decoder.start()
        self.addCleanup(decoder.stop)

    def saved(self):
        return sorted(Path(self.temp).glob("decoded/*"))

    def add(self, name, data=b"raw"):
        (self.root / name).write_bytes(data)
        self.parse(name)
        return self.files()[name]

    def read(self, fid):
        engine.ON_DEMAND_CACHE.clear()
        return engine.load_packets_list_on_demand(fid)

    def test_imported_capture_opens_without_decoding_again(self):
        fid = self.add("a.pkt")
        self.assertEqual(self.decoder.call_count, 1)
        self.assertEqual(self.read(fid)[0]["payload"], "SpellID: 10\nNote: decoded")
        self.assertEqual(self.decoder.call_count, 1)

    def test_archive_members_are_kept_apart(self):
        with zipfile.ZipFile(self.root / "a.zip", "w") as bundle:
            bundle.writestr("one.pkt", b"1")
            bundle.writestr("two.pkt", b"2")
        self.parse("a.zip")
        self.assertEqual(len(self.saved()), 2)
        for fid in self.files().values():
            self.assertEqual(len(self.read(fid)), 1)
        self.assertEqual(self.decoder.call_count, 2)

    def test_changed_capture_or_decoder_is_decoded_again(self):
        fid = self.add("a.pkt")
        (self.root / "a.pkt").write_bytes(b"other content")
        self.read(fid)
        self.assertEqual(self.decoder.call_count, 2)
        self.assertEqual(len(self.saved()), 1)
        with patch.object(engine.decoded_cache, "_decoder_state", return_value=("new",)):
            self.read(fid)
        self.assertEqual(self.decoder.call_count, 3)

    def test_least_recently_used_copy_is_removed_first(self):
        first, second = self.add("a.pkt"), self.add("b.pkt")
        for path in self.saved():
            os.utime(path, (1, 1))
        self.read(first)
        size = self.saved()[0].stat().st_size
        with patch.dict(os.environ, WPP_DECODED_CACHE_GIB=str(size * 2.5 / 1024 ** 3)):
            self.add("c.pkt")
            self.assertEqual(len(self.saved()), 2)
            calls = self.decoder.call_count
            self.read(first)
            self.assertEqual(self.decoder.call_count, calls)
            self.read(second)
            self.assertEqual(self.decoder.call_count, calls + 1)

    def test_disabled_cache_and_quarantine_leave_no_copies(self):
        with patch.dict(os.environ, WPP_DECODED_CACHE_GIB="0"):
            self.add("a.pkt")
            self.assertEqual(self.saved(), [])
        self.add("b.pkt")
        self.assertEqual(len(self.saved()), 1)
        junk_cleaner.quarantine(str(self.root), "b.pkt")
        self.assertEqual(self.saved(), [])

    def test_damaged_copy_is_replaced(self):
        fid = self.add("a.pkt")
        [copy] = self.saved()
        copy.write_bytes(copy.read_bytes()[:-12])
        with self.assertRaises(HTTPException):
            self.read(fid)
        self.assertEqual(len(self.read(fid)), 1)
        self.assertEqual(self.decoder.call_count, 2)
