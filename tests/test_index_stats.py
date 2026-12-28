import unittest
from unittest.mock import patch

from routers import search_routes
from test_access_accounts import run_in_app


class StatsTests(unittest.TestCase):
    def test_slow_scan_starts_cache_expiry_at_completion(self):
        with (patch.object(search_routes, "_disk_cache", ("previous", 1, 0)),
              patch.object(search_routes, "_scan_count", return_value=2) as walk,
              patch.object(search_routes, "monotonic", side_effect=[1, 22, 23])):
            self.assertEqual(search_routes._disk_count("previous"), 2)
            self.assertEqual(search_routes._disk_count("previous"), 2)
            walk.assert_called_once()

    def test_regular_users_only_see_aggregates_and_cached_disk_counts(self):
        run_in_app("""
from pathlib import Path
from database import save_config
from routers import search_routes
root = Path("captures").resolve()
root.mkdir()
save_config("", str(root), str(Path("tmp").resolve()))
(root / "example.pkt").touch()
vault = root / ".wpp-quarantine"
vault.mkdir()
(vault / "hidden.pkt").touch()
with closing(get_db()) as conn, conn:
    conn.execute("INSERT INTO parse_stats(filename,status,error_msg) VALUES ('broken.pkt','error','private path')")
    conn.execute("INSERT INTO sniff_files(filename) VALUES ('example.pkt')")
    conn.execute("INSERT INTO opcodes(direction,opcode,opcode_hex) VALUES ('ServerToClient','UNKNOWN','0x10')")
    conn.execute("INSERT INTO file_opcodes VALUES (1,1,2)")
with client() as owner, client() as admin, client() as user, patch.object(search_routes, 'monotonic', return_value=1) as timer:
    assert user.get('/api/stats').status_code == 401
    assert user.get('/api/export-unparsed').status_code == 401
    owner.post('/api/auth/setup',json=account('first')).raise_for_status()
    owner.post('/api/auth/users',json=account('staff','admin')).raise_for_status()
    admin.post('/api/auth/login',json=account('staff')).raise_for_status()
    owner.post('/api/auth/users',json=account('member')).raise_for_status()
    user.post('/api/auth/login',json=account('member')).raise_for_status()
    for c, privileged in [(owner, True), (admin, True), (user, False)]:
        data = c.get('/api/stats').json()
        assert data['total_disk_files'] == data['parsed_files'] == data['error_files'] == 1, data
        assert bool(data['recent_errors']) == privileged
        assert ('private path' in str(data)) == privileged
        (root / 'new.pkt').touch()
        report = c.get('/api/export-unparsed').text
        assert '0x10' in report and 'example.pkt' in report and 'On disk: 1' in report, report
        assert ('private path' in report) == ('broken.pkt' in report) == privileged, report
    timer.return_value = 17
    assert user.get('/api/stats').json()['total_disk_files'] == 2
""")
