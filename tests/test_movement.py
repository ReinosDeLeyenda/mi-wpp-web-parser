from contextlib import closing
from unittest.mock import patch

import database
import parser_engine as engine
from routers import search_routes
import test_index_sources as fixtures

BOSS = "Full: 0xF130008F0401729A Type: Creature Entry: 36612 Low: 94874"
PET = "Full: 0xF130008F0501729B Type: Creature Entry: 36613 Low: 94875"


def pos(x, y=0):
    return f"X: {x} Y: {y} Z: 42"


class MovementTests(fixtures.IndexFixture):
    def setUp(self):
        super().setUp()
        search_routes._CT_TIMELINE_CACHE.clear()
        self.addCleanup(search_routes._CT_TIMELINE_CACHE.clear)
        network = patch("urllib.request.urlopen")
        self.network = network.start()
        self.addCleanup(network.stop)
        self.packets = []
        # A capture with nothing but movement is rejected on import.
        self.add("SMSG_TEST", "SpellID: 1")

    def add(self, opcode, body, seconds=0):
        number = len(self.packets) + 1
        stamp = f"01/01/2020 {seconds // 3600:02}:{seconds // 60 % 60:02}:{seconds % 60:02}.000"
        self.packets.append(f"ServerToClient: {opcode} (0x10) Time: {stamp} Number: {number}\n{body}\n\n")

    def move(self, start, end, seconds=0, mover=BOSS, extra=""):
        self.add("SMSG_ON_MONSTER_MOVE",
                 f"MoverGUID: {mover}\nPosition: {start}\n{extra}Waypoint Endpoint: {end}", seconds)

    def load(self):
        (self.root / "moves.txt").write_text("".join(self.packets), encoding="utf8")
        self.parse("moves.txt")
        return self.files()["moves.txt"]

    def timeline(self):
        return search_routes.get_capture_creature_timeline(self.load(), 36612)

    def boss_points(self, result):
        [track] = [t for t in result["tracks_3d"] if t["role"] == "boss"]
        return [p[1:3] for p in track["pts"]]

    def test_movement_reaches_the_timeline_but_not_the_index_or_search(self):
        self.move(pos(0), pos(10))
        result = self.timeline()
        self.assertEqual(self.boss_points(result), [[0, 0], [10, 0]])
        self.assertEqual([e["cat"] for e in result["events"]], ["move"])
        fid = self.files()["moves.txt"]
        self.assertEqual(len(engine.load_packets_list_on_demand(fid)), 1)
        self.assertEqual(search_routes.search_packets(fid, "", "", "", 10, 0)["total_in_file"], 1)
        self.assertEqual(len(list(engine.iter_packets_on_demand(fid, include_movement=True))), 2)

    def test_waypoints_viewer_lists_creature_routes(self):
        self.move(pos(0), pos(10))
        result = search_routes.get_capture_waypoints(self.load())
        self.assertEqual(result["pkts_scanned"], 2)
        [route] = result["movers"]
        self.assertEqual((route["entry"], route["count"]), ("36612", 2))

    def test_movement_of_others_facing_the_creature_is_not_its_own(self):
        self.move(pos(0), pos(10))
        self.move(pos(50), pos(60), mover=PET, extra=f"FacingGUID: {BOSS}\n")
        result = self.timeline()
        self.assertEqual(self.boss_points(result), [[0, 0], [10, 0]])
        self.assertEqual(len(result["events"]), 1)

    def test_endpoint_comes_after_the_intermediate_waypoints(self):
        self.move(pos(0), f"{pos(30)}\n[1] WayPoints: {pos(10, 5)}\n[2] WayPoints: {pos(20, 5)}")
        route = [[0, 0], [10, 5], [20, 5], [30, 0]]
        self.assertEqual(self.boss_points(self.timeline()), route)
        [mover] = search_routes.get_capture_waypoints(self.files()["moves.txt"])["movers"]
        self.assertEqual([[p["x"], p["y"]] for p in mover["points"]], route)

    def test_long_captures_keep_the_last_encounter(self):
        for i in range(500):
            self.move(pos(i % 2 * 10), pos(5), seconds=i)
        self.move(pos(100), pos(110), seconds=3600)
        self.assertEqual(self.boss_points(self.timeline()), [[100, 0], [110, 0]])

    def test_spells_do_not_crowd_movement_out_of_the_event_list(self):
        for _ in range(700):
            self.add("SMSG_SPELL_GO", f"Caster GUID: {BOSS}\nSpell ID: 69076")
        self.move(pos(0), pos(10))
        cats = [e["cat"] for e in self.timeline()["events"]]
        self.assertEqual((cats.count("spell"), cats.count("move")), (650, 1))

    def test_unknown_names_are_reported_without_waiting_for_the_network(self):
        self.add("SMSG_SPELL_GO", f"Caster GUID: {BOSS}\nSpell ID: 69076")
        result = self.timeline()
        self.assertEqual(result["missing_names"], {"spells": [69076], "npcs": [36612]})
        self.network.assert_not_called()
        with closing(database.get_db()) as conn:
            conn.execute("INSERT INTO entity_names(expansion, kind, entry, name) VALUES ('V3', 'spell', 69076, 'Bone Storm')")
            conn.commit()
        search_routes._CT_TIMELINE_CACHE.clear()
        result = search_routes.get_capture_creature_timeline(self.files()["moves.txt"], 36612)
        self.assertEqual(result["missing_names"]["spells"], [])
        self.assertIn("Bone Storm (#69076)", result["events"][0]["title"])

    def test_spells_name_their_caster(self):
        player = "Full: 0x28000000276408D Type: Player Low: 41304205"
        named = f"{player} Name: Reii"
        self.move(pos(0), pos(10))
        self.add("MSG_MOVE_HEARTBEAT", f"GUID: {player}\nPosition: {pos(5)}")
        target = f"Target GUID: {BOSS}"
        self.add("SMSG_SPELL_GO", f"Caster GUID: {player}\nCaster Unit GUID: {player}\nSpell ID: 1\n{target}")
        self.add("SMSG_SPELL_GO", f"Caster GUID: Full: 0x4700 Type: Item Low: 5\nCaster Unit GUID: {named}\nSpell ID: 2\n{target}")
        self.add("SMSG_SPELL_GO", f"Caster GUID: {BOSS}\nCaster Unit GUID: {BOSS}\nSpell ID: 3\nTarget GUID: {named}")
        self.add("SMSG_SPELL_GO", f"Caster GUID: {PET}\nCaster Unit GUID: {PET}\nSpell ID: 4\n{target}")
        self.add("SMSG_SPELL_GO", f"Caster GUID: Full: 0xF1407C8F6200040C Type: Pet Entry: 8163170 Low: 1\nSpell ID: 5\n{target}")
        self.add("SMSG_AURA_UPDATE", f"GUID: {BOSS}\n[0] Slot: 1\n[0] Spell ID: 6\n[0] Caster GUID: {named}")
        self.add("SMSG_AURA_UPDATE", f"GUID: {BOSS}\n[0] Spell ID: 7\n[1] Spell ID: 8\n[1] Caster GUID: {named}")
        result = self.timeline()
        casters = {e["spell_id"]: (e["caster_type"], e["caster_label"]) for e in result["events"] if e["cat"] == "spell"}
        reii, boss = ("player", "Reii"), ("boss", "[36612] Boss")
        self.assertEqual(casters, {1: reii, 2: reii, 3: boss, 4: ("creature", "[36613] Add"),
                                   5: ("player", "Mascota"), 6: reii, 7: boss})
        self.assertEqual([t["label"] for t in result["tracks_3d"] if t["role"] == "player"], ["Reii"])
