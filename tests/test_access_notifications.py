import unittest

from test_access_accounts import run_in_app


class NotificationTests(unittest.TestCase):
    def test_redacted_configuration_and_mock_deliveries(self):
        run_in_app(r"""
import json
from routers import notifications_routes as n
with client() as owner, client() as admin:
    owner.post('/api/auth/setup', json=account('first')).raise_for_status()
    owner.post('/api/auth/users', json=account('second','admin')).raise_for_status()
    admin.post('/api/auth/login', json=account('second')).raise_for_status()
    path='/api/notifications'
    assert admin.get(path).status_code==403
    assert admin.post(path,json={}).status_code==403
    settings=dict(events=dict(on_parse_done=True,on_cleanup=False),
                  telegram=dict(enabled=True,bot_token="123:mock-token",chat_id="test"),
                  discord=dict(enabled=True,webhook_url="https://discord.com/api/webhooks/1/mock-url"),
                  custom=dict(enabled=True,url="https://example.invalid/mock-destination",
                              headers_json=json.dumps(dict(Authorization="mock-header"))))
    r=owner.post(path,json=settings)
    assert r.status_code==200, r.text
    saved=owner.get(path)
    for field in ['mock-token','mock-url','mock-header','mock-destination']:
        assert field not in saved.text and field not in r.text
    cfg=saved.json()
    assert cfg['custom']['headers_json']==n.MASK
    assert owner.post(path,json=cfg).status_code==200
    assert n.load_notif_config()['telegram']==settings['telegram']
    os.environ['WPP_WEBHOOK_HOSTS']=''
    dns=[(2,1,6,'',('8.8.8.8',443))]
    with patch.object(n.socket, 'getaddrinfo', return_value=dns):
        assert n._check_custom_host('https://example.invalid')=='8.8.8.8'
        dns.append((2,1,6,'',('127.0.0.1',443)))
        try:
            n._check_custom_host('https://example.invalid')
        except ValueError:
            pass
        else:
            raise AssertionError('Mixed public and private addresses must be rejected')
    os.environ['WPP_WEBHOOK_HOSTS']='example.invalid'
    with patch.object(n,'_send') as send:
        text='Quote "x", slash \\, newline\n{title}'
        n.notify_event('on_parse_done','Title',text)
        assert send.call_count==3
        tg,dc,custom=[call.args[0] for call in send.call_args_list]
        assert tg.full_url=='https://api.telegram.org/bot123:mock-token/sendMessage'
        assert json.loads(tg.data)['text'].endswith(text)
        assert json.loads(dc.data)['allowed_mentions']=={'parse':[]}
        assert json.loads(custom.data)['message']==text
        assert custom.get_header('Authorization')=='mock-header'
        send.side_effect=OSError('mock-header')
        failed=owner.post(path+'/test',json=dict(channel='custom'))
        assert failed.status_code==400 and 'mock-header' not in failed.text
        send.reset_mock()
        cfg['custom']['url']='http://example.invalid/other'
        owner.post(path,json=cfg).raise_for_status()
        assert 'mock-header' not in n.load_notif_config()['custom']['headers_json']
        assert owner.post(path+'/test',json=dict(channel='custom')).status_code==400
        send.assert_not_called()
    with patch.object(n.http.client, 'HTTPSConnection') as connection:
        connection.return_value.getresponse.return_value.__enter__.return_value.status=302
        assert owner.post(path+'/test',json=dict(channel='telegram')).status_code==400
        connection.assert_called_once()
    assert owner.post(path,json={'custom':dict(method=3)}).status_code==400
    n.record_sniff_uploader('item.zip','tester')
    assert n.get_sniff_uploader('item.zip -> file.pkt')=='tester'
""")
