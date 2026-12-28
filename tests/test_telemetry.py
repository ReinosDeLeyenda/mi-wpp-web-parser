import unittest

from test_access_accounts import run_in_app


class TelemetryTests(unittest.TestCase):
    def test_timeouts_cache_and_history(self):
        run_in_app("""
import json
from pathlib import Path
from database import save_config
from routers import ram_utils
root = Path('sniffs').resolve()
tmp = Path('temp').resolve()
root.mkdir()
tmp.mkdir()
save_config('', str(root), str(tmp))
(root / 'group.zip').touch()
(root / 'late.pkt').touch()
with closing(get_db()) as conn, conn:
    conn.execute("INSERT INTO sniff_files(filename) VALUES ('group.zip -> one.txt')")
    conn.execute("INSERT INTO parse_stats(filename,status,error_msg) VALUES ('late.pkt','error','timeout')")
with client() as owner:
    owner.post('/api/auth/setup',json=account('first'))
    data = owner.get('/api/system-stats').json()
    assert (data['partial_errors'],data['unparsed_sniffs'],data['parsed_sniffs']) == (1,1,1),data
    assert owner.get('/api/timeout-sniffs').json()['count'] == 1
    with patch('parser_engine.process_single_entry',return_value=17) as run:
        r=owner.post('/api/force-parse-timeout',json={'rel_path':'late.pkt'})
        assert r.json()['packets'] == 17
        assert run.call_args.kwargs['force_no_timeout']
ram_utils.record_and_summarize_ram(2.5)
ram_utils.save_ram_samples()
assert json.loads(Path(ram_utils.RAM_HISTORY_FILE).read_text())[-1]==2.5
ram_utils.clear_ram_history()
assert json.loads(Path(ram_utils.RAM_HISTORY_FILE).read_text())==[]
for name in ['idx_user_files','idx_live','idx_abandoned']:
    (tmp/name).mkdir()
(tmp/'idx_live'/'.wpp-index-owner').write_text(str(os.getpid()))
(tmp/'idx_abandoned'/'.wpp-index-owner').write_text('123456789')
# A fresh Windows timestamp may equal the current clock tick.
for marker in tmp.glob("idx_*/.wpp-index-owner"):
    os.utime(marker, (1_700_000_000, 1_700_000_000))
ram_utils.cleanup_orphan_temps(str(tmp))
assert (tmp/'idx_live').exists() and (tmp/'idx_user_files').exists()
assert not (tmp/'idx_abandoned').exists()
""")
