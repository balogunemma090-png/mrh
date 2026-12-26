#!/bin/bash
set -e
cd ~
mkdir -p ~/mrh-server-backup && cp ~/mysite/*.py ~/mrh-server-backup/ && cp ~/mrh.db ~/mrh-server-backup/
cat > ~/mysite/p.py <<'MRH_PY'
from flask import abort, jsonify, request
from flask_app import app, db, need, telegram_user
import time

BONUS = 20

def setup():
    c = db()
    try:
        c.execute('ALTER TABLE users ADD COLUMN bonus_paid INTEGER DEFAULT 0')
    except Exception:
        pass
    try:
        c.execute('ALTER TABLE users ADD COLUMN first_mine INTEGER')
    except Exception:
        pass
    with c:
        # people already mining, or who already have MRH, get their best known start day
        c.execute('UPDATE users SET first_mine=CASE WHEN start>0 THEN start ELSE joined END '
                  'WHERE first_mine IS NULL AND (start>0 OR bal>0)')
        c.execute('CREATE TRIGGER IF NOT EXISTS first_mining AFTER UPDATE OF start ON users '
                  'WHEN NEW.start>0 AND NEW.first_mine IS NULL BEGIN '
                  'UPDATE users SET first_mine=NEW.start WHERE id=NEW.id; END')
    c.close()

setup()

def lvl(bal):
    L = 1
    while L < 500 and bal >= need(L + 1) - 0.01:
        L += 1
    return L

@app.route('/p/<action>', methods=['GET', 'POST'])
def profile(action):
    uid = telegram_user()['id']
    if not (action == 'me' or (action == 'claim' and request.method == 'POST')):
        abort(404)
    c = db()
    with c:
        me = c.execute('SELECT * FROM users WHERE id=?', (uid,)).fetchone()
        if not me:
            abort(404)
        friends = c.execute('SELECT * FROM users WHERE ref=? ORDER BY bal DESC', (uid,)).fetchall()
        # one bonus per wallet, and never for your own wallet
        used = {me['wallet']} | {f['wallet'] for f in friends if f['bonus_paid']}
        ready = []
        for f in friends:
            if f['passed'] and not f['bonus_paid'] and f['wallet'] not in used:
                used.add(f['wallet'])
                ready.append(f['id'])
        claimed = sum(1 for f in friends if f['bonus_paid'])
        if action == 'claim':
            for i in ready:
                if c.execute('UPDATE users SET bonus_paid=1 WHERE id=? AND bonus_paid=0', (i,)).rowcount:
                    c.execute('UPDATE users SET bal=bal+? WHERE id=?', (BONUS, uid))
                    claimed += 1
            ready = []
        joined = me['joined'] or int(time.time())
        out = dict(
            passed=bool(me['passed']),
            days=(int(time.time()) - me['first_mine']) // 86400 + 1 if me['first_mine'] else 0,
            passno=c.execute('SELECT COUNT(*) FROM users WHERE joined<? OR (joined=? AND id<=?)',
                             (joined, joined, uid)).fetchone()[0],
            qualified=claimed + len(ready), claimed=claimed, waiting=BONUS * len(ready),
            crew=[dict(name=f['name'], level=lvl(f['bal']), passed=bool(f['passed'])) for f in friends[:100]])
    c.close()
    return jsonify(out)
MRH_PY
cat > ~/mysite/a.py <<'MRH_PY'
from flask import abort, jsonify, request
from flask_app import app, db, telegram_user
from extra import ADMIN, setup as task_tables

def setup():
    c = db()
    c.execute('CREATE TABLE IF NOT EXISTS banned (id INTEGER PRIMARY KEY)')
    return c

setup().close()
task_tables().close()

@app.before_request
def block_suspended():
    if request.method == 'OPTIONS' or not request.path.startswith(('/api/', '/x/', '/w/', '/p/')):
        return
    uid = telegram_user()['id']
    c = setup()
    hit = c.execute('SELECT 1 FROM banned WHERE id=?', (uid,)).fetchone()
    c.close()
    if hit and uid != ADMIN:
        return jsonify(error='Account suspended'), 403

@app.route('/a/<action>', methods=['GET', 'POST'])
def admin_tools(action):
    uid, post = telegram_user()['id'], request.method == 'POST'
    c, target = setup(), request.args.get('id', 0, type=int)
    with c:
        if action == 'unlink' and post:
            c.execute('UPDATE users SET wallet=NULL WHERE id=?', (uid,))
            out = {'ok': True}
        else:
            if uid != ADMIN:
                abort(403)
            if post and target and target != ADMIN:
                if action == 'suspend':
                    c.execute('INSERT OR IGNORE INTO banned VALUES (?)', (target,))
                elif action == 'restore':
                    c.execute('DELETE FROM banned WHERE id=?', (target,))
                elif action == 'delete':
                    c.execute('DELETE FROM claims WHERE user=?', (target,))
                    c.execute('DELETE FROM withdrawals WHERE user=? AND status="pending"', (target,))
                    c.execute('UPDATE users SET ref=NULL WHERE ref=?', (target,))
                    c.execute('DELETE FROM users WHERE id=?', (target,))
            out = {'banned': [r[0] for r in c.execute('SELECT id FROM banned')]}
    c.close()
    return jsonify(out)
MRH_PY
cat > ~/fix_server.py <<'MRH_PY'
import os, re
os.chdir(os.path.expanduser('~/mysite'))

def change(name, old, new):
    s = open(name).read()
    if new in s:
        return
    assert s.count(old) == 1, 'Could not find the line in ' + name
    open(name, 'w').write(s.replace(old, new))

s = open('flask_app.py').read()
block = """        if request.method == 'POST' and action == 'mine':
            if not row['start']:
                c.execute('UPDATE users SET start=? WHERE id=? AND start=0', (now, u['id']))
            elif now - row['start'] >= 60:
                part = min((now - row['start']) / DAY, 1)
                c.execute('UPDATE users SET bal=bal+?, start=? WHERE id=? AND start=?',
                          (reward(row['bal']) * part, now, u['id'], row['start']))
"""
s, n = re.subn(r" +if request\.method == 'POST' and action == 'mine':\n.*?(?= +elif request\.method == 'POST' and action == 'daily':)",
               lambda m: block, s, flags=re.S)
assert n == 1, 'Could not find mining in flask_app.py'
if 'import a\n' not in s:
    s = s.rstrip('\n') + '\nimport a\n'
open('flask_app.py', 'w').write(s)

change('extra.py', "    except (OSError, KeyError, ValueError):\n        return False", "    except (OSError, KeyError, ValueError):\n        return None")
change('extra.py', """            if name and not joined(name, uid):
                out['error'] = 'Join the channel first'""", """            member = joined(name, uid) if name else True
            if member is None:
                out['error'] = 'Cannot check this channel yet. The admin must add @MRHMiningBot as a channel admin.'
            elif not member:
                out['error'] = 'Join the channel first'""")
change('w.py', "        out['wallet'] = bool(me and me['wallet'])\n",
       "        out['wallet'] = bool(me and me['wallet'])\n        out['address'] = me['wallet'] if me else None\n")
print('FILES CHANGED')
MRH_PY
cat > ~/mysite/v.py <<'MRH_PY'
import hashlib, hmac, json, os, time, urllib.request
from flask import abort, jsonify, request
from flask_app import app, db, telegram_user, HOME
from extra import ADMIN, setup as task_tables
import w, a

SITE = 'https://balogunemma090-png.github.io/mrh/'
NAME, BIO, STORY, ADS = -1, -2, -3, -4
AD_REWARD, AD_LIMIT = 2, 10

def read(name):
    try:
        with open(os.path.join(HOME, name)) as f:
            return f.read().strip()
    except OSError:
        return ''

def secret(what):
    return hmac.new(read('token.txt').encode(), what.encode(), hashlib.sha256).hexdigest()[:32]

def day(back=0):
    return time.strftime('%Y-%m-%d', time.gmtime(time.time() - back * 86400))

def setup():
    task_tables().close()
    c = db()
    for col in ('streak INTEGER DEFAULT 0', 'streak_day TEXT DEFAULT ""'):
        try:
            c.execute('ALTER TABLE users ADD COLUMN ' + col)
        except Exception:
            pass
    with c:
        # MRH from a paid withdrawal goes to the admin's balance
        c.execute('CREATE TRIGGER IF NOT EXISTS wallet_user AFTER UPDATE OF status ON withdrawals '
                  "WHEN NEW.status='paid' AND OLD.status='pending' BEGIN "
                  'UPDATE users SET bal=bal+NEW.amount WHERE id=%d; END' % ADMIN)
    c.close()

setup()

@app.before_request
def old_daily_off():
    if request.path == '/api/daily' and request.method == 'POST':
        abort(404)

def once(c, uid, task, key, reward):
    if not c.execute('INSERT OR IGNORE INTO claims VALUES (?, ?, ?)', (uid, task, key)).rowcount:
        return False
    c.execute('UPDATE users SET bal=bal+? WHERE id=?', (reward, uid))
    return True

def bio(uid):
    try:
        url = f'https://api.telegram.org/bot{read("token.txt")}/getChat?chat_id={uid}'
        with urllib.request.urlopen(url, timeout=10) as r:
            return json.load(r)['result'].get('bio', '')
    except (OSError, KeyError, ValueError):
        return ''

@app.route('/v/<action>', methods=['GET', 'POST'])
def v(action):
    u = telegram_user()
    uid, post = u['id'], request.method == 'POST'
    if action not in ('state', 'daily', 'name', 'bio', 'story') or (action != 'state' and not post):
        abort(404)
    c, out = db(), {}
    with c:
        if uid != ADMIN and c.execute('SELECT 1 FROM banned WHERE id=?', (uid,)).fetchone():
            abort(403)
        me = c.execute('SELECT * FROM users WHERE id=?', (uid,)).fetchone()
        if not me:
            abort(404)
        if action == 'daily':
            if me['streak_day'] != day() and me['daily'] != day():
                n = me['streak'] % 7 + 1 if me['streak_day'] == day(1) else 1
                c.execute('UPDATE users SET bal=bal+?, streak=?, streak_day=?, daily=? WHERE id=? AND streak_day IS NOT ?',
                          (4 + n, n, day(), day(), uid, day()))
        elif action == 'name':
            if '@mrhminingbot' not in (u.get('first_name', '') + u.get('last_name', '')).lower():
                out['error'] = 'Add @MRHMiningBot to your Telegram name, close the app, then open it again'
            else:
                once(c, uid, NAME, 'once', 20)
        elif action == 'bio':
            if f'mrhminingbot?startapp=ref_{uid}' not in bio(uid).lower():
                out['error'] = 'Your invite link is not in your bio yet (your bio must be visible to the bot)'
            else:
                once(c, uid, BIO, 'once', 20)
        elif action == 'story':
            if not c.execute('SELECT 1 FROM claims WHERE user=? AND task=? AND day>=?', (uid, STORY, day(1))).fetchone():
                once(c, uid, STORY, day(), 5)
        me = c.execute('SELECT * FROM users WHERE id=?', (uid,)).fetchone()
        today = me['streak_day'] == day() or me['daily'] == day()
        if me['streak_day'] == day():
            done_days = me['streak']
        elif me['streak_day'] == day(1):
            done_days = me['streak'] % 7
        else:
            done_days = 0
        has = lambda task, since: bool(c.execute(
            'SELECT 1 FROM claims WHERE user=? AND task=? AND day>=?', (uid, task, since)).fetchone())
        seen = c.execute('SELECT COUNT(*) FROM claims WHERE user=? AND task=? AND day LIKE ?',
                         (uid, ADS, day() + '#%')).fetchone()[0]
        out.update(days=done_days, today=today, wait=86400 - int(time.time()) % 86400,
                   name=has(NAME, ''), bio=has(BIO, ''), story=has(STORY, day(1)),
                   ads=dict(block=read('adsgram.txt'), seen=seen, limit=AD_LIMIT, reward=AD_REWARD))
        if uid == ADMIN:
            out['passed'] = [r[0] for r in c.execute('SELECT id FROM users WHERE passed=1')]
    c.close()
    return jsonify(out)

@app.route('/ads')
def ad_watched():
    """Called by the ad company after a user finishes an ad."""
    if not read('token.txt') or not hmac.compare_digest(request.args.get('key', ''), secret('ads')):
        abort(403)
    uid = request.args.get('userid', 0, type=int)
    c = db()
    with c:
        if c.execute('SELECT 1 FROM users WHERE id=?', (uid,)).fetchone() and \
                not c.execute('SELECT 1 FROM banned WHERE id=?', (uid,)).fetchone():
            seen = c.execute('SELECT COUNT(*) FROM claims WHERE user=? AND task=? AND day LIKE ?',
                             (uid, ADS, day() + '#%')).fetchone()[0]
            if seen < AD_LIMIT:
                once(c, uid, ADS, f'{day()}#{seen}', AD_REWARD)
    c.close()
    return 'ok'

@app.route('/bot/hook', methods=['POST'])
def bot_hook():
    if not read('token.txt') or not hmac.compare_digest(
            request.headers.get('X-Telegram-Bot-Api-Secret-Token', ''), secret('hook')):
        abort(403)
    m = (request.get_json(silent=True) or {}).get('message') or {}
    if m.get('chat', {}).get('type') != 'private' or not m.get('text', '').startswith('/start'):
        return 'ok'
    return jsonify(method='sendPhoto', chat_id=m['chat']['id'], photo=SITE + 'welcome.jpg',
                   caption='Welcome to MRH Mining ⛏\nMine, complete tasks and invite friends.',
                   reply_markup={'inline_keyboard': [[{'text': '🚀 Open MRH Mining', 'web_app': {'url': SITE + '?v=30'}}]]})
MRH_PY
grep -qx 'import p' ~/mysite/flask_app.py || printf '\nimport p\n' >> ~/mysite/flask_app.py
python3 ~/fix_server.py
grep -qx 'import v' ~/mysite/flask_app.py || printf '\nimport v\n' >> ~/mysite/flask_app.py
cd ~/mysite
python3 - <<'MRH_HOOK'
import json, urllib.parse, urllib.request
import flask_app, v
print('SERVER OK')
try:
    data = urllib.parse.urlencode({'url': 'https://230emma.pythonanywhere.com/bot/hook', 'secret_token': v.secret('hook'),
                                   'allowed_updates': json.dumps(['message']), 'drop_pending_updates': 'true'}).encode()
    with urllib.request.urlopen('https://api.telegram.org/bot' + v.read('token.txt') + '/setWebhook', data, timeout=20) as r:
        print('BOT WELCOME OK' if json.load(r)['ok'] else 'BOT WELCOME FAILED')
except Exception as e:
    print('BOT WELCOME FAILED:', type(e).__name__)
print('Your private ad reward link (do not share it):')
print('https://230emma.pythonanywhere.com/ads?userid=[userId]&key=' + v.secret('ads'))
MRH_HOOK
touch /var/www/230emma_pythonanywhere_com_wsgi.py 2>/dev/null && echo 'SERVER RELOADED' || echo 'Now press Reload on the Web tab'
