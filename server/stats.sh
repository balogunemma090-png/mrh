set -e
[ -f ~/flask_app.py.before-stats ] || cp ~/mysite/flask_app.py ~/flask_app.py.before-stats
cat > ~/mysite/stats.py <<'PY'
import time
from flask import abort, jsonify, request
from flask_app import app, db, telegram_user
from extra import ADMIN

def setup():
    c = db()
    with c:
        c.execute('CREATE TABLE IF NOT EXISTS seen (id INTEGER PRIMARY KEY, at INTEGER)')
        # people who mined in the last 30 days count from the start
        c.execute('INSERT OR IGNORE INTO seen SELECT id, start FROM users WHERE start > ?', (int(time.time()) - 30 * 86400,))
    c.close()

setup()

@app.before_request
def remember_visit():
    if request.path == '/api/me' and request.method != 'OPTIONS':
        uid = telegram_user()['id']
        c = db()
        with c:
            c.execute('INSERT OR REPLACE INTO seen VALUES (?, ?)', (uid, int(time.time())))
        c.close()

@app.route('/s/stats')
def stats():
    if telegram_user()['id'] != ADMIN:
        abort(403)
    now = int(time.time())
    c = db()
    count = lambda days: c.execute('SELECT COUNT(*) FROM seen JOIN users USING (id) WHERE at > ?', (now - days * 86400,)).fetchone()[0]
    out = dict(total=c.execute('SELECT COUNT(*) FROM users').fetchone()[0], month=count(30), today=count(1))
    c.close()
    return jsonify(out)
PY
grep -qx 'import stats' ~/mysite/flask_app.py || printf '\nimport stats\n' >> ~/mysite/flask_app.py
cd ~/mysite && python3 -c "import flask_app; print('SERVER OK')"
touch /var/www/230emma_pythonanywhere_com_wsgi.py 2>/dev/null && echo 'SERVER RELOADED' || echo 'Now press Reload on the Web tab'
