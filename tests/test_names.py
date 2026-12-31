import io
import json
import urllib.error
from unittest.mock import patch

from parsers.versions import expansion_code
from routers import search_routes
import test_index_sources as fixtures


class NameTests(fixtures.IndexFixture):
    def setUp(self):
        super().setUp()
        search_routes._UNKNOWN_NAMES.clear()
        self.addCleanup(search_routes._UNKNOWN_NAMES.clear)

    def resolve(self, reply, spells):
        with patch("urllib.request.urlopen", side_effect=reply) as network:
            result = search_routes.resolve_entity_names("", ",".join(map(str, spells)), "", "", None)
        return result["names"]["spell"], network.call_count

    def test_names_and_unknown_entries_are_remembered(self):
        def reply(req, timeout):
            if "/spell/2?" in req.full_url:
                raise urllib.error.HTTPError(req.full_url, 404, "Not found", None, None)
            return io.BytesIO(json.dumps({"name": "Bone Storm"}).encode())
        names, calls = self.resolve(reply, [1, 2])
        self.assertEqual((names["1"]["name"], "2" in names, calls), ("Bone Storm", False, 2))
        names, calls = self.resolve(reply, [1, 2])
        self.assertEqual((names["1"]["name"], calls), ("Bone Storm", 0))

    def test_unreachable_site_is_abandoned_early_and_retried_later(self):
        names, calls = self.resolve(OSError("offline"), range(1, 101))
        self.assertEqual(names, {})
        self.assertLess(calls, 20)
        self.assertGreater(self.resolve(OSError("offline"), [1])[1], 0)

    def test_names_come_from_the_expansion_of_the_capture(self):
        name = "wow_3_12340_test.txt"
        (self.root / name).write_text(fixtures.packet_text("test"), encoding="utf8")
        self.parse(name)
        self.assertEqual(expansion_code("wotlk"), "V3")
        self.assertEqual(expansion_code("cata"), "V4")
        with patch("urllib.request.urlopen", side_effect=OSError("offline")) as network:
            search_routes.resolve_entity_names("", "53338", "", "", self.files()[name])
        self.assertIn("dataEnv=8&", network.call_args.args[0].full_url)
