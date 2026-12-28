from contextlib import closing
import sqlite3
import subprocess
import sys
from unittest.mock import patch
import zlib

from fastapi import HTTPException

import database
import parser_engine as engine
from parsers import sqlite_handler, txt_pkt_handler, versions
from routers import search_routes
import test_index_sources as fixtures


class StreamTests(fixtures.IndexFixture):
    def test_text_probes_have_a_size_limit_even_on_one_long_line(self):
        source = self.root / "text.txt"
        source.write_text("x" * (256 * 1024) + "\nBuild: 47720\n" + fixtures.packet_text("test")
                          + "| 00 01 02 03 04 05 06 07", encoding="utf8")
        self.assertFalse(txt_pkt_handler.is_valid_wpp_txt(source))
        self.assertFalse(txt_pkt_handler._is_raw_hexdump(source))
        self.assertEqual(versions.detect_expansion_from_header(source), ("all", ""))
        source.write_text("Build: 47720", encoding="utf8")
        with patch.object(versions, "HEADER_CHARS", len("Build: 4772")):
            self.assertEqual(versions.detect_expansion_from_header(source), ("all", ""))
        source.write_text("x\f" + fixtures.packet_text("test"), encoding="utf8")
        self.assertFalse(txt_pkt_handler.is_valid_wpp_txt(source))
        source.write_text(fixtures.packet_text("Build: 47720"), encoding="utf-8-sig")
        self.assertTrue(txt_pkt_handler.is_valid_wpp_txt(source))
        self.assertEqual(versions.detect_expansion_from_header(source), versions.map_build_info(47720))

    def test_reindex_invalidates_worker_cache(self):
        source = self.root / "text.txt"
        source.write_text(fixtures.packet_text("old", 100), encoding="utf8")
        self.parse(source.name)
        fid = self.files()[source.name]
        self.assertEqual(len(engine.load_packets_list_on_demand(fid)), 100)
        self.assertIn(fid, engine.ON_DEMAND_CACHE)
        source.write_text(fixtures.packet_text("new", 134), encoding="utf8")
        subprocess.run([sys.executable, "-c", """
import database, parser_engine, sys
database.CONFIG_PATH, database.DB_PATH, path = sys.argv[1:]
assert parser_engine.index_txt_to_db(path, "text.txt") == 134
""", database.CONFIG_PATH, database.DB_PATH, str(source)], check=True, timeout=30)
        self.assertEqual(len(engine.load_packets_list_on_demand(fid)), 134)
        # A decoder or setting can change the indexed content without changing source timestamps.
        with closing(database.get_db()) as conn:
            conn.execute("UPDATE index_metadata SET revision=revision+1")
            conn.commit()
        with patch.object(engine, "_iter_source", return_value=[]):
            self.assertEqual(list(engine.iter_packets_on_demand(fid)), [])
        source.unlink()
        with self.assertRaises(HTTPException):
            engine.load_packets_list_on_demand(fid)

    def test_interrupted_stream_is_not_cached_and_cleans_up(self):
        import zipfile
        with zipfile.ZipFile(self.root / "a.zip", "w") as zf:
            zf.writestr("packets.txt", fixtures.packet_text("A", 100))
        self.parse("a.zip")
        fid = self.files()["a.zip"]
        stream = engine.iter_packets_on_demand(fid)
        next(stream)
        stream.close()
        self.assertNotIn(fid, engine.ON_DEMAND_CACHE)
        self.assertEqual(list((self.root / "temp").iterdir()), [])

    def test_changed_source_stops_reindex_and_preserves_old_totals(self):
        source = self.root / "source.txt"
        source.write_text(fixtures.packet_text("A", 10), encoding="utf8")
        self.parse(source.name)

        def changing_packets(path):
            yield {"direction": "ServerToClient", "opcode": "B", "opcode_hex": "0xff",
                   "timestamp": "now", "payload": "changed"}
            source.write_text("changed", encoding="utf8")

        with patch.object(engine, "iter_packets_from_txt", changing_packets), self.assertRaises(HTTPException):
            self.parse(source.name)
        with closing(database.get_db()) as conn:
            self.assertEqual(conn.execute("SELECT SUM(pkt_count) FROM file_opcodes").fetchone()[0], 10)

    def test_count_all_but_only_collect_page(self):
        source = self.root / "rows.txt"
        source.write_text(fixtures.packet_text("example", 100), encoding="utf8")
        self.parse(source.name)
        fid = self.files()[source.name]
        with patch.object(engine, "_CACHE_BYTES", 128):
            result = search_routes.search_packets(fid, "", "", "", 2, 60)
        self.assertEqual(result["total_in_file"], 100)
        self.assertEqual(result["total_matched"], 100)
        self.assertEqual([row["packet_number"] for row in result["packets"]], [61, 62])
        self.assertNotIn(fid, engine.ON_DEMAND_CACHE)

    def test_sqlite_stream_with_payload_limit(self):
        source = self.root / "source.sqlite"
        with closing(sqlite3.connect(source)) as conn:
            conn.executescript("""
                CREATE TABLE packets(id INTEGER PRIMARY KEY, opcode_id INTEGER, payload_z BLOB);
                CREATE TABLE opcodes(id INTEGER PRIMARY KEY, direction TEXT, opcode TEXT, opcode_hex TEXT);
                INSERT INTO opcodes VALUES(1, 'ServerToClient', 'SMSG_TEST', '0x10');
            """)
            conn.execute("INSERT INTO packets VALUES(1, 1, ?)", (zlib.compress(b"SpellID: 123"),))
            conn.commit()
        self.assertEqual(self.parse(source.name), 1)
        pkt = next(engine.iter_packets_on_demand(self.files()[source.name]))
        self.assertEqual(pkt["payload"], "SpellID: 123")
        self.assertEqual(pkt["opcode"], "SMSG_TEST")
        with patch.object(sqlite_handler, "MAX_PAYLOAD", 8), self.assertRaises(HTTPException) as failure:
            self.parse(source.name)
        self.assertIn("size limit", failure.exception.detail)
        with closing(sqlite3.connect(source)) as conn:
            conn.execute("UPDATE packets SET payload_z=?", (zlib.compress(b"x" * 1024),))
            conn.commit()
        with patch.object(sqlite_handler, "MAX_PAYLOAD", 64), self.assertRaises(HTTPException) as failure:
            self.parse(source.name)
        self.assertIn("decompression limit", failure.exception.detail)
