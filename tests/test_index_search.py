from contextlib import closing
import sqlite3
from unittest import skipUnless
from unittest.mock import patch

import database
from routers import search_routes as routes
import test_index_sources as fixtures


def search(opcode="", query="", direction=""):
    return routes.search_files_with_matches("", "", opcode, query, direction)


class SearchTests(fixtures.IndexFixture):
    def setUp(self):
        super().setUp()
        self.source = self.root / "text.txt"
        first = fixtures.packet_text('Unique "phrase"').replace("SpellID: 10", "SpellID: 0012")
        rest = fixtures.packet_text("common", 99).replace("ServerToClient", "ClientToServer")
        rest = rest.replace("SMSG_TEST", "CMSG_TEST").replace("SpellID: 10", "MapID: 10")
        self.source.write_text(first + rest, encoding="utf8")

    def test_lightweight_counts_and_coverage(self):
        self.parse(self.source.name)
        self.assertEqual(search()["files"][0]["match_count"], 100)
        self.assertEqual(search("SMSG")["files"][0]["match_count"], 1)
        self.assertEqual(search("CMSG")["files"][0]["match_count"], 99)
        self.assertEqual(search("SMSG", direction="ClientToServer")["files"], [])
        self.assertEqual(search("SMSG AND CMSG")["files"], [])
        self.assertEqual(search("SMSG OR CMSG")["files"][0]["match_count"], 100)
        self.assertEqual(search("SMSG%")["files"], [])
        self.assertFalse(search()["full_text_index"])
        self.assertIsNone(search(query="Spell:12")["files"][0]["match_count"])
        self.assertEqual(search(query="Spell:10")["files"], [])
        self.assertEqual(routes.get_expansion_counts("SMSG", "", "")["counts"]["all"], 1)
        with closing(database.get_db()) as conn:
            self.assertFalse(conn.execute("SELECT 1 FROM packet_payloads").fetchone())
            self.assertFalse(conn.execute("SELECT 1 FROM sqlite_master WHERE name='packet_fts'").fetchone())

    @skipUnless(database.full_text_available(), "SQLite FTS5 trigram tokenizer required")
    def test_full_text_reindex_updates_counts_and_coverage(self):
        self.parse(self.source.name)
        fid = self.files()[self.source.name]
        self.configure(full_text_index=True)
        self.assertEqual(search(query="Unique")["unindexed_count"], 1)
        self.parse(self.source.name)
        self.assertEqual(search(query="Unique")["unindexed_count"], 0)
        for query, expected in [
            ("Unique", 1), ("unique", 1), ("nique", 1), ('"phrase"', 1),
            ('Unique "phrase"', 1), ("common", 99), ("Spell:12", 1), ("Map:10", 99),
            ("common AND NOT Spell:12", 99), ("Unique OR common", 100), ("NOT common", 1),
            ("12", 1), ("Map:12", 0), ("common AND Unique", 0),
        ]:
            with self.subTest(query=query):
                files = search(query=query)["files"]
                self.assertEqual(sum(f["match_count"] for f in files), expected)
                self.assertEqual(routes.search_packets(fid, "", query, "", 10, 0)["total_matched"], expected)
                self.assertEqual(routes.get_expansion_counts("", query, "")["counts"]["all"], int(bool(expected)))
        self.assertEqual(search("CMSG", "Unique")["files"], [])
        self.assertEqual(search("CMSG", "common")["files"][0]["match_count"], 99)
        self.assertEqual(search(query="Unique", direction="ClientToServer")["files"], [])
        self.source.write_text(fixtures.packet_text("changed", 7), encoding="utf8")
        self.parse(self.source.name)
        self.assertEqual(search(query="Unique")["files"], [])
        self.assertEqual(search(query="changed")["files"][0]["match_count"], 7)
        with closing(database.get_db()) as conn:
            conn.execute("DELETE FROM sniff_files WHERE id=?", (fid,))
            self.assertFalse(conn.execute("SELECT 1 FROM index_metadata").fetchone())
            self.assertFalse(conn.execute("SELECT 1 FROM packet_payloads").fetchone())
            self.assertFalse(conn.execute("SELECT 1 FROM packet_fts WHERE packet_fts MATCH 'changed'").fetchone())
            conn.execute("INSERT INTO packet_fts(packet_fts, rank) VALUES('integrity-check', 1)")

    @skipUnless(database.full_text_available(), "SQLite FTS5 trigram tokenizer required")
    def test_disabling_full_text_drops_only_derived_payloads(self):
        self.configure(full_text_index=True)
        self.parse(self.source.name)
        self.configure()
        self.assertEqual(search()["files"][0]["match_count"], 100)
        self.assertIsNone(search(query="Spell:12")["files"][0]["match_count"])
        with closing(database.get_db()) as conn:
            self.assertFalse(conn.execute("SELECT 1 FROM packet_payloads").fetchone())
            self.assertFalse(conn.execute("SELECT 1 FROM index_metadata WHERE full_text=1").fetchone())
            conn.execute("INSERT INTO packet_fts(packet_fts, rank) VALUES('integrity-check', 1)")

    def test_missing_fts_support_does_not_rewrite_summary(self):
        from fastapi import HTTPException
        self.parse(self.source.name)
        self.configure(full_text_index=True)
        with patch("parser_engine.full_text_available", return_value=False), self.assertRaises(HTTPException):
            self.parse(self.source.name)
        self.assertEqual(search()["files"][0]["match_count"], 100)


    @skipUnless(database.full_text_available(), "SQLite FTS5 trigram tokenizer required")
    def test_fts_failure_rolls_back_summaries(self):
        self.parse(self.source.name)
        self.configure(full_text_index=True)
        self.source.write_text(fixtures.packet_text("new", 7), encoding="utf8")
        with patch("parser_engine.ensure_full_text", side_effect=sqlite3.OperationalError), self.assertRaises(sqlite3.OperationalError):
            self.parse(self.source.name)
        self.assertEqual(search()["files"][0]["match_count"], 100)
        self.assertEqual(search()["unindexed_count"], 1)
