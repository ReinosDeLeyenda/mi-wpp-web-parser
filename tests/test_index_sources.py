import os
import sqlite3
import tempfile
import unittest
import zipfile
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

from fastapi import HTTPException

import database
import parser_engine as engine


def packet_text(tag, count=1):
    return "".join(
        f"ServerToClient: SMSG_TEST (0x10) Time: 01/01/2020 00:00:00.000 Number: {n}\n"
        f"SpellID: 10\nNote: {tag}\n\n" for n in range(1, count + 1)
    )


class IndexFixture(unittest.TestCase):
    def setUp(self):
        ws = tempfile.TemporaryDirectory()
        self.addCleanup(ws.cleanup)
        self.root = Path(ws.name)
        self.temp = str(self.root / "temp")
        values = patch.multiple(database, DB_PATH=str(self.root / "index.db"),
                                CONFIG_PATH=str(self.root / "config.json"))
        values.start()
        self.addCleanup(values.stop)
        self.addCleanup(engine.ON_DEMAND_CACHE.clear)
        self.configure()

    def configure(self, **opts):
        database.save_config("", str(self.root), self.temp, **opts)

    def parse(self, name):
        return engine._raw_process_single_entry(name, "", str(self.root), self.temp)

    def raw_db(self):
        source = self.root / "input.sqlite"
        with closing(sqlite3.connect(source)) as conn:
            conn.executescript("""
                CREATE TABLE header(key TEXT, value TEXT);
                INSERT INTO header VALUES('build', '47720');
                CREATE TABLE packets(id INTEGER PRIMARY KEY, timestamp TEXT,
                                     direction INTEGER, opcode INTEGER, data BLOB);
                INSERT INTO packets VALUES(1, '2026-01-01T00:00:00', 1, 16, X'AA');
            """)
        return source

    def decode(self, *args, **kwargs):
        out = self.root / "decoded.txt"
        out.write_text(packet_text("decoded"), encoding="utf8")
        return str(out)

    def files(self):
        with closing(database.get_db()) as conn:
            return {row["filename"]: row["id"] for row in conn.execute("SELECT * FROM sniff_files")}



class SourceTests(IndexFixture):
    def test_open_sqlite_is_not_indexed_or_served_from_cache(self):
        source = self.root / "open.sqlite"
        with closing(sqlite3.connect(source)) as db:
            db.execute("PRAGMA journal_mode=WAL")
            db.execute("CREATE TABLE packets (id INTEGER PRIMARY KEY, opcode TEXT, payload TEXT)")
            db.execute("INSERT INTO packets(opcode, payload) VALUES ('SMSG_TEST', 'original')")
            db.commit()
        self.assertEqual(self.parse(source.name), 1)
        fid = self.files()[source.name]
        self.assertEqual(len(engine.load_packets_list_on_demand(fid)), 1)
        self.assertFalse(engine._has_sidecars(source))
        with closing(sqlite3.connect(source)) as db:
            db.execute("INSERT INTO packets(opcode, payload) VALUES ('SMSG_TEST', 'pending')")
            db.commit()
            with self.assertRaises(HTTPException) as failure:
                self.parse(source.name)
            self.assertEqual(failure.exception.status_code, 409)
            with self.assertRaises(HTTPException):
                engine.load_packets_list_on_demand(fid)
        self.assertEqual(self.parse(source.name), 2)
        self.assertEqual(len(engine.load_packets_list_on_demand(fid)), 2)
        stream = engine.iter_packets_on_demand(fid)
        next(stream)
        Path(str(source) + "-journal").touch()
        with self.assertRaises(HTTPException):
            list(stream)

    def test_linked_sqlite_alias_is_not_treated_as_a_closed_snapshot(self):
        source = self.raw_db()
        alias = source.with_name("alias.db")
        try:
            os.link(source, alias)
        except OSError:
            self.skipTest("Hard links unavailable")
        with self.assertRaises(HTTPException) as failure:
            self.parse(alias.name)
        self.assertEqual(failure.exception.status_code, 409)

    def test_archive_with_sqlite_sidecars_is_rejected_before_indexing(self):
        source = self.raw_db()
        archive = self.root / "live.zip"
        for suffix in ("-WAL", "-shm", "-journal"):
            with self.subTest(suffix=suffix):
                with zipfile.ZipFile(archive, "w") as zf:
                    zf.writestr("a.txt", packet_text("one"))
                    zf.write(source, "inner/input.sqlite")
                    zf.writestr("inner/input.sqlite" + suffix, b"active")
                with self.assertRaises(HTTPException) as failure:
                    self.parse(archive.name)
                self.assertEqual(failure.exception.status_code, 409)
                self.assertEqual(self.files(), {})

    def test_index_directory_marks_owner_and_cleans_up_on_error(self):
        (self.root / "example.txt").write_text(packet_text("one"), encoding="utf8")

        def fail(*args):
            marks = list(Path(self.temp).glob("idx_*/.wpp-index-owner"))
            self.assertEqual(len(marks), 1)
            self.assertEqual(int(marks[0].read_text()), os.getpid())
            raise RuntimeError

        with patch.object(engine, "index_txt_to_db", fail), self.assertRaises(RuntimeError):
            self.parse("example.txt")
        self.assertEqual(list(Path(self.temp).iterdir()), [])

    def test_failed_decoder_never_deletes_sqlite_or_outer_archive(self):
        self.configure(auto_delete_verified=True)
        source = self.raw_db()
        archive = self.root / "container.zip"
        with zipfile.ZipFile(archive, "w") as zf:
            zf.write(source, source.name)
            zf.writestr("sibling.txt", packet_text("sibling"))
        for path in (source, archive):
            original = path.read_bytes()
            with self.assertRaises(HTTPException):
                self.parse(path.name)
            self.assertEqual(original, path.read_bytes())
        self.assertFalse((self.root / "input.sqlite.zip").exists())

    def test_verified_archival_is_explicit_and_reversible(self):
        source = self.raw_db()
        original = source.read_bytes()
        with patch.object(engine, "run_wpp_decodifier", self.decode):
            self.assertEqual(self.parse(source.name), 1)
            self.assertEqual(original, source.read_bytes())
            self.configure(auto_delete_verified=True)
            self.assertEqual(self.parse(source.name), 1)
            self.assertFalse(source.exists())
            with zipfile.ZipFile(self.root / "input.sqlite.zip") as zf:
                self.assertEqual(original, zf.read("input.sqlite.original"))
                self.assertTrue(zf.read("input.pkt").startswith(b"PKT"))
            self.assertEqual(list(self.files()), ["input.sqlite.zip"])
            self.assertEqual(self.parse("input.sqlite.zip"), 1)

    def test_failure_after_archival_keeps_verified_archive(self):
        self.configure(auto_delete_verified=True)
        source = self.raw_db()
        original = source.read_bytes()
        with (patch.object(engine, "run_wpp_decodifier", self.decode),
              patch.object(engine, "_remove_stale_rows", side_effect=RuntimeError)):
            with self.assertRaises(RuntimeError):
                self.parse(source.name)
        with zipfile.ZipFile(self.root / "input.sqlite.zip") as zf:
            self.assertEqual(original, zf.read("input.sqlite.original"))

    def test_change_during_decode_keeps_source(self):
        self.configure(auto_delete_verified=True)
        source = self.raw_db()

        def mutate(*args, **kwargs):
            with closing(sqlite3.connect(source)) as conn:
                conn.execute("UPDATE header SET value='12340'")
                conn.commit()
            return self.decode()

        with patch.object(engine, "run_wpp_decodifier", mutate):
            with self.assertRaises(HTTPException):
                self.parse(source.name)
        self.assertTrue(source.exists())
        self.assertFalse((self.root / "input.sqlite.zip").exists())

    def test_existing_archive_and_failed_index_keep_original(self):
        self.configure(auto_delete_verified=True)
        source = self.raw_db()
        dest = self.root / "input.sqlite.zip"
        original = source.read_bytes()
        with patch.object(engine, "run_wpp_decodifier", self.decode):
            with patch.object(engine, "index_txt_to_db", side_effect=RuntimeError):
                with self.assertRaises(RuntimeError):
                    self.parse(source.name)
            self.assertEqual(source.read_bytes(), original)
            self.assertFalse(dest.exists())
            dest.write_bytes(b"existing")
            self.parse(source.name)
            self.assertEqual(dest.read_bytes(), b"existing")
            self.assertEqual(source.read_bytes(), original)

    def test_member_identity_survives_reopen_and_reindex(self):
        archive = self.root / "captures.zip"
        with zipfile.ZipFile(archive, "w") as zf:
            zf.writestr("a/same.txt", packet_text("left", 2))
            zf.writestr("b/same.txt", packet_text("right", 3))
        self.assertEqual(self.parse(archive.name), 5)
        files = self.files()
        self.assertEqual(len(files), 2)
        for member, tag, count in (("a", "left", 2), ("b", "right", 3)):
            pkts = engine.load_packets_list_on_demand(files[f"captures.zip -> {member}/same.txt"])
            self.assertEqual(len(pkts), count)
            self.assertIn(tag, pkts[0]["payload"])
        with zipfile.ZipFile(archive, "w") as zf:
            zf.writestr("a/same.txt", packet_text("left", 2))
        self.parse(archive.name)
        self.assertEqual(list(self.files()), ["captures.zip"])

    def test_awps_conversion_does_not_overwrite_a_sibling_packet_file(self):
        archive = self.root / "pair.zip"
        with zipfile.ZipFile(archive, "w") as zf:
            zf.writestr("sample.awps", "Time: 12345;OpcodeValue: 10;Packet: 0102\n")
            zf.writestr("sample_from_awps.pkt", b"PKT-sibling")

        def decode(path, name, *args, **kwargs):
            raw = Path(path).read_bytes()
            if name.endswith(".awps"):
                self.assertTrue(raw.startswith(b"PKT\x01\x03"))
            else:
                self.assertEqual(raw, b"PKT-sibling")
            Path(path).rename(Path(path).with_suffix(".working"))
            return self.decode()

        with patch.object(engine, "run_wpp_decodifier", decode):
            self.assertEqual(self.parse(archive.name), 2)
            for file_id in self.files().values():
                self.assertEqual(len(engine.load_packets_list_on_demand(file_id)), 1)

    def test_legacy_ambiguous_basename_requires_reindex(self):
        files = ["work/step_0/a/same.txt", "work/step_0/b/same.txt"]
        self.assertEqual(engine.choose_archive_member(files[:1], "work", "same.txt"), files[0])
        with self.assertRaises(HTTPException):
            engine.choose_archive_member(files, "work", "same.txt")
