import unittest

from test_access_accounts import run_in_app


class ProgramTests(unittest.TestCase):
    def test_legacy_link_supersedes_a_previous_upload(self):
        run_in_app("""
from pathlib import Path
from routers import programs_routes as p
with client() as owner:
    owner.post('/api/auth/setup',json=account('first')).raise_for_status()
    p.LEGACY_DIR.mkdir()
    old = p.LEGACY_DIR / 'item_old.txt'
    old.write_bytes(b'previous upload')
    link = 'https://example.org/current'
    legacy = dict(id='item',name='Link',file_path=str(old),url=link)
    invalid = dict(id='broken',name='Unavailable',url='not a URL')
    p.save_json(p.DATA_FILE,[legacy,invalid])
    def catalog():
        return owner.get('/api/programs').json()['programs']
    current, broken = catalog()
    assert current['url'] == current['download_url'] == link and 'file_path' not in current
    assert not broken['download_url']
    assert owner.get('/api/programs/item/download').status_code == 404
    assert owner.get('/static/programs/item_old.txt').status_code == 404
    owner.post('/api/programs/item/track-download').raise_for_status()
    assert catalog()[0]['download_count'] == 1
    assert owner.put('/api/programs/broken', data=dict(name='Invalid',url='not a URL')).status_code == 400
    owner.put('/api/programs/item',data=dict(name='Updated',url=link)).raise_for_status()
    assert not p._load_programs()[0]['file_path']
    assert old.read_bytes() == b'previous upload'
    for url in [link, '/static/programs/other.txt', None, '   ']:
        p.save_json(p.DATA_FILE,[dict(legacy,url=url)])
        assert catalog()[0]['download_url'] == (link if url == link else '')
        assert owner.get('/api/programs/item/download').status_code == 404
        owner.delete('/api/programs/item').raise_for_status()
        assert old.read_bytes() == b'previous upload'
""")

    def test_empty_catalog_and_legacy_sample(self):
        run_in_app("""
from routers import programs_routes as p
with client() as owner:
    owner.post('/api/auth/setup',json=account('first')).raise_for_status()
    def catalog():
        return owner.get('/api/programs').json()['programs']
    assert catalog()==[]
    sample=dict(id='ymir-default',name='Ymir',uploaded_by='system',url='https://github.com')
    p.save_json(p.DATA_FILE,[sample])
    assert catalog()==[]
    owner.post('/api/programs',data=dict(name='New',url='https://example.org')).raise_for_status()
    assert p._load_programs()[0]==sample
    assert [item['name'] for item in catalog()]==['New']
    sample['url']='https://example.org/real'
    p.save_json(p.DATA_FILE,[sample])
    assert catalog()[0]['download_url']==sample['url']
    p.DATA_FILE.write_text('{')
    try:
        p._load_programs()
    except ValueError:
        pass
    else:
        raise AssertionError('Invalid catalog must not be treated as empty')
""")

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
    assert guest.get('/'+asset.as_posix()).status_code==404
    assert member.get('/api/programs/old/download').status_code==404
    assert owner.get('/api/programs/old/download').content==b'legacy'
""")
