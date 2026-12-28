import unittest

from test_access_accounts import run_in_app


class ProgramTests(unittest.TestCase):
    def test_program_visibility_storage_and_downloads(self):
        run_in_app("""
from pathlib import Path
from routers import programs_routes as p
with client() as owner, client() as member, client() as guest, client() as admin:
    owner.post('/api/auth/setup',json=account('first')).raise_for_status()
    for c, role in [(member,'user'),(admin,'admin')]:
        owner.post('/api/auth/users',json=account(role,role)).raise_for_status()
        c.post('/api/auth/login',json=account(role)).raise_for_status()
    assert member.post('/api/programs',data=dict(name='Utility')).status_code==403
    d=owner.post('/api/program-dirs',data=dict(name='Private',visibility='owner')).json()['directory']['id']
    fields=dict(name='Sample',dir_id=d)
    upload=dict(file=('sample.txt',b'test content'))
    r=owner.post('/api/programs',data=fields,files=upload)
    assert r.status_code==200, r.text
    item=r.json()['program']
    assert 'file_path' not in item
    url=item['download_url']
    assert owner.get(url).content==b'test content'
    assert admin.get(url).status_code==404
    assert guest.get(url).status_code==401
    assert member.get(url).status_code==404
    assert all(e['id']!=item['id'] for e in member.get('/api/programs').json()['programs'])
    assert not (Path('static')/'programs').exists()
    assert owner.delete('/api/program-dirs/'+d).status_code==409
    assert admin.post('/api/programs',data=fields,files=upload).status_code==403
    assert owner.put('/api/program-dirs/'+d,data=dict(name='Cycle',parent_id=d)).status_code==403
    path='/api/programs/' + item['id']
    assert owner.put(path,data=dict(name='Public',url=url)).status_code==200
    assert member.get(url).content==b'test content'
    with patch.object(p,'save_json',side_effect=OSError) as store:
        try:
            owner.put(path,data=dict(name='Replacement'),files=dict(file=('other.txt',b'other')))
        except Exception:
            store.assert_called_once()
        else:
            raise AssertionError('Replacement should fail when metadata writing fails')
    assert member.get(url).content==b'test content'
    assert len(list(p.UPLOAD_DIR.iterdir()))==1
    with patch.object(Path,'unlink',side_effect=PermissionError):
        p._remove_previous(Path('orphan'))
    assert owner.put(path,data=dict(name='Public',url='https://example.org')).status_code==200
    assert not list(p.UPLOAD_DIR.iterdir())
    assert owner.delete(path).status_code==200
    assert owner.delete('/api/program-dirs/'+d).status_code==200
    legacy=Path('static/programs')
    legacy.mkdir()
    asset=legacy/'old_sample.txt'
    asset.write_bytes(b'legacy')
    p.save_json(p.DATA_FILE,[dict(id='old',name='Old',visibility='owner',file_path=str(asset),url='/static/programs/'+asset.name)])
    assert guest.get('/'+str(asset)).status_code==404
    assert member.get('/api/programs/old/download').status_code==404
    assert owner.get('/api/programs/old/download').content==b'legacy'
""")
