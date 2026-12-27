set -e
[ -f ~/flask_app.py.before-repeat ] || cp ~/mysite/flask_app.py ~/flask_app.py.before-repeat
cat > ~/mysite/repeat.py <<'PY'
import time
from flask import abort, jsonify, request
from flask_app import app, db, telegram_user
from extra import ADMIN, channel, joined

def setup():
    c = db()
    with c:
        c.execute('CREATE TABLE IF NOT EXISTS banned (id INTEGER PRIMARY KEY)')
        c.execute('CREATE TABLE IF NOT EXISTS rtasks (id INTEGER PRIMARY KEY AUTOINCREMENT, '
                  'title TEXT, link TEXT, reward INTEGER, hours INTEGER)')
        c.execute('CREATE TABLE IF NOT EXISTS rclaims (user INTEGER, task INTEGER, at INTEGER, PRIMARY KEY(user, task))')
    c.close()

setup()

@app.route('/t/<action>', methods=['GET', 'POST'])
def repeating(action):
    uid = telegram_user()['id']
    post, now, out = request.method == 'POST', int(time.time()), {}
    c = db()
    if uid != ADMIN and c.execute('SELECT 1 FROM banned WHERE id=?', (uid,)).fetchone():
        c.close()
        abort(403)
    if action == 'claim' and post:
        t = c.execute('SELECT * FROM rtasks WHERE id=?', (request.args.get('id'),)).fetchone()
        if not t:
            out['error'] = 'This task was removed'
        else:
            name = channel(t['link'])
            member = joined(name, uid) if name else True
            if member is None:
                out['error'] = 'Cannot check this channel yet. The admin must add @MRHMiningBot as a channel admin.'
            elif not member:
                out['error'] = 'Join the channel first'
            else:
                with c:
                    ok = c.execute('INSERT INTO rclaims VALUES (?, ?, ?) ON CONFLICT(user, task) '
                                   'DO UPDATE SET at=excluded.at WHERE rclaims.at <= ?',
                                   (uid, t['id'], now, now - t['hours'] * 3600)).rowcount
                    if ok:
                        c.execute('UPDATE users SET bal=bal+? WHERE id=?', (t['reward'], uid))
                    else:
                        out['error'] = 'Not time yet'
    elif action in ('add', 'delete') and post:
        if uid != ADMIN:
            c.close()
            abort(403)
        with c:
            if action == 'add':
                title, link = request.args.get('title', '').strip(), request.args.get('link', '').strip()
                reward, hours = request.args.get('reward', 0, type=int), request.args.get('hours', 0, type=int)
                if title and link.startswith('https://') and 0 < reward <= 100 and 0 < hours <= 720:
                    c.execute('INSERT INTO rtasks (title, link, reward, hours) VALUES (?, ?, ?, ?)',
                              (title[:60], link, reward, hours))
                else:
                    out['error'] = 'Need a title, an https link, a reward from 1 to 100 and hours from 1 to 720'
            else:
                c.execute('DELETE FROM rtasks WHERE id=?', (request.args.get('id'),))
                c.execute('DELETE FROM rclaims WHERE task=?', (request.args.get('id'),))
    elif action != 'list':
        c.close()
        abort(404)
    out['tasks'] = []
    for t in c.execute('SELECT * FROM rtasks ORDER BY id'):
        last = c.execute('SELECT at FROM rclaims WHERE user=? AND task=?', (uid, t['id'])).fetchone()
        wait = max(0, last['at'] + t['hours'] * 3600 - now) if last else 0
        out['tasks'].append(dict(t, wait=wait))
    c.close()
    return jsonify(out)
PY
grep -qx 'import repeat' ~/mysite/flask_app.py || printf '\nimport repeat\n' >> ~/mysite/flask_app.py
cd ~/mysite && python3 -c "import flask_app; print('SERVER OK')"
touch /var/www/230emma_pythonanywhere_com_wsgi.py 2>/dev/null && echo 'SERVER RELOADED' || echo 'Now press Reload on the Web tab'
