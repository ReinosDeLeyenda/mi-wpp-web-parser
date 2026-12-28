import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest


def run_in_app(checks):
    root = Path(__file__).resolve().parents[1]
    with tempfile.TemporaryDirectory() as work:
        shutil.copy(root / "wow_versions.json", work)
        env = dict(os.environ, WPP_STATE_DIR="", PYTHONPATH=str(root), WPP_MODE="local", WPP_TRUSTED_PROXIES="",
                   WPP_ORIGIN="", WPP_SETUP_TOKEN="", GITHUB_CLIENT_ID="", GITHUB_CLIENT_SECRET="",
                   GITHUB_CALLBACK_URL="", WPP_GITHUB_SIGNUP="")
        subprocess.run([sys.executable, "-c", """
import os
from contextlib import closing
from urllib.parse import parse_qs, urlparse
from unittest.mock import patch
from fastapi.testclient import TestClient
from app import app
from routers import auth_routes
from database import get_db
def client(base="http://127.0.0.1"):
    return TestClient(app, base_url=base, client=("127.0.0.1", 50000), follow_redirects=False)
def account(name,role='user'):
    return dict(username=name,email=name+'@example.invalid',password='test-only-password',role=role)
"""+checks], cwd=work, env=env, timeout=40, check=True)


class AccountTests(unittest.TestCase):
    def test_auth_limits_and_recovery(self):
        run_in_app("""
from concurrent.futures import ThreadPoolExecutor
import access
with client() as c, patch.object(access, 'monotonic', return_value=10) as clock:
    path = '/api/auth/login'
    logout = c.build_request('POST','/api/auth/logout')
    logout.headers.pop('content-length',None)
    assert c.send(logout).status_code == 200
    assert c.post('/api/auth/logout',content=b' ' * (64 * 1024)).status_code == 200
    assert c.post(path,content=b' ' * (64 * 1024 + 1)).status_code == 413
    assert c.post(path,content=iter([b'{}'])).status_code == 411
    with patch.object(auth_routes, 'verify_password', wraps=auth_routes.verify_password) as verify:
        assert c.post(path,json=account('unknown')).status_code == 401
        verify.assert_called_once()
    for _ in range(11):
        assert c.post(path,json={}).status_code == 422
    blocked = c.post('/api/auth/setup',json=account('first'))
    assert blocked.status_code == 429 and blocked.headers['retry-after']=='60'
    assert c.get('/api/auth/status').status_code == 200
    with TestClient(app,base_url='http://127.0.0.1',client=('127.0.0.2',1234)) as other:
        assert other.post(path,json={}).status_code == 422
    clock.return_value = 70
    with patch.object(auth_routes.hashlib,'pbkdf2_hmac',side_effect=ValueError):
        try:
            auth_routes.hash_password('sample')
        except ValueError:
            pass
    for _ in range(4):
        assert auth_routes._password_slots.acquire(blocking=False)
    try:
        assert c.post('/api/auth/setup',json=account('first')).status_code == 429
        assert c.get('/api/auth/status').json()['needs_setup']
        busy = c.post(path,json=account('first'))
        assert busy.status_code == 429 and busy.headers['retry-after']=='2'
    finally:
        for _ in range(4):
            auth_routes._password_slots.release()
    assert c.post('/api/auth/setup',json=account('first')).status_code == 200
    with ThreadPoolExecutor(max_workers=8) as pool:
        delays = list(pool.map(access.auth_retry_after, ['192.0.2.10'] * 20))
    assert delays.count(0) == 12 and delays.count(60) == 8
    assert access.auth_retry_after('::ffff:192.0.2.10') == 60
    for i in range(12):
        assert access.auth_retry_after('2001:db8::' + str(i)) == 0
    assert access.auth_retry_after('2001:db8::999') == 60
    for i in range(4097):
        access.auth_retry_after('2001:db8:%x::1' % i)
    assert len(access._auth_windows) == 4096
""")

    def test_accounts_and_session_revocation(self):
        run_in_app("""
with client() as owner, client() as admin, client() as member:
    assert owner.get('/api/auth/status').json()['needs_setup']
    setup = owner.post('/api/auth/setup',json=account('first'))
    assert setup.json()['role']=='owner'
    assert owner.post('/api/auth/setup',json=account('second')).status_code==409
    admin_id=owner.post('/api/auth/users',json=account('staff','admin')).json()['id']
    assert admin.post('/api/auth/login',json=account('staff')).status_code==200
    assert admin.get('/api/settings').status_code==200
    assert admin.post('/api/settings',json={}).status_code==403
    for role in ['admin','owner']:
        assert admin.post('/api/auth/users',json=account('another',role)).status_code==403
    member_id=admin.post('/api/auth/users',json=account('member')).json()['id']
    assert [u['role'] for u in admin.get('/api/auth/users').json()['users']]==['user']
    assert admin.delete('/api/auth/users/'+str(setup.json()['id'])).status_code==403
    assert member.post('/api/auth/login',json=account('member')).status_code==200
    assert member.get('/api/auth/users').status_code==403
    assert member.post('/api/parse').status_code==403
    assert member.get('/api/settings').status_code==403
    saved=member.cookies.get('wpp_session')
    assert member.post('/api/auth/logout').status_code==200
    member.cookies.set('wpp_session',saved)
    assert not member.get('/api/auth/status').json()['authenticated']
    member.cookies.clear()
    assert member.post('/api/auth/login',json=account('member')).status_code==200
    with client() as old:
        old.cookies.set('wpp_session',member.cookies.get('wpp_session'))
        assert member.post('/api/auth/update-profile',json=dict(current_password=account('member')['password'],new_password='updated-test-only')).status_code==200
        assert not old.get('/api/auth/status').json()['authenticated']
        assert member.get('/api/auth/status').json()['authenticated']
    assert admin.delete('/api/auth/users/'+str(member_id)).status_code==200
    assert not member.get('/api/auth/status').json()['authenticated']
    assert owner.delete('/api/auth/users/'+str(admin_id)).status_code==200
    assert not admin.get('/api/auth/status').json()['authenticated']
    with closing(get_db()) as conn, conn:
        conn.execute("UPDATE users SET role='admin'")
    assert not owner.get('/api/auth/status').json()['authenticated']
    auth_routes._ensure_users_table()
    assert not owner.get('/api/auth/status').json()['authenticated']
    assert owner.post('/api/auth/login',json=account('first')).json()['role']=='owner'
""")

    def test_bootstrap_has_one_winner(self):
        run_in_app("""
from concurrent.futures import ThreadPoolExecutor
def setup(name):
    with client() as c:
        return c.post('/api/auth/setup', json=account(name)).status_code
with ThreadPoolExecutor(max_workers=2) as pool:
    assert sorted(pool.map(setup, ['first','other'])) == [200,409]
with closing(get_db()) as conn:
    assert conn.execute('SELECT COUNT(*) FROM users').fetchone()[0] == 1
""")

    def test_remote_bootstrap(self):
        run_in_app("""
os.environ.update(WPP_MODE='public',WPP_ORIGIN='https://example.org')
with client('https://example.org') as c:
    assert c.get('/api/auth/status').json()['setup_token_required']
    assert c.post('/api/auth/setup',json=account('first')).status_code==403
    os.environ['WPP_SETUP_TOKEN']='test-bootstrap'
    r=c.post('/api/auth/setup',json=dict(account('first'),setup_token='test-bootstrap'))
    assert r.status_code==200 and 'Secure' in r.headers['set-cookie']
    assert c.get('/api/browse-file').status_code==403
""")

    def test_explicit_github_linking(self):
        run_in_app("""
os.environ.update(GITHUB_CLIENT_ID="mock",GITHUB_CLIENT_SECRET="mock")
def callback(c,link=False):
    start=c.get('/api/auth/github/login',params={'link':link})
    url=urlparse(start.headers['location'])
    assert url.netloc=='github.com' and url.path=='/login/oauth/authorize'
    params=parse_qs(url.query)
    assert params['code_challenge_method']==['S256']
    return c.get('/api/auth/github/callback',params={'state':params['state'][0],'code':'mock'})
with client() as owner, client() as guest:
    assert owner.post('/api/auth/setup',json=account('first')).status_code==200
    assert guest.get('/api/auth/github/login?link=1').status_code==401
    with patch.object(auth_routes,'_github_json',side_effect=[{'access_token':'mock'}, {'id':123,'login':'first'}]*3) as api:
        assert callback(guest).headers['location'].endswith('gh_err=link_required')
        assert callback(owner,True).headers['location']=='/'
        assert owner.get('/api/auth/status').json()['github_linked']
        assert callback(guest).headers['location']=='/'
        assert guest.get('/api/auth/status').json()['role']=='owner'
        assert api.call_args_list[0].args[0]=='https://github.com/login/oauth/access_token'
        assert api.call_args_list[1].args[0]=='https://api.github.com/user'
""")
