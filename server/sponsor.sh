set -e
[ -s ~/monetag_key.txt ] || python3 -c "import secrets; print(secrets.token_hex(16))" > ~/monetag_key.txt
chmod 600 ~/monetag_key.txt
cat > ~/mysite/sponsor.py <<'PY'
# Sponsored ad task: MRH is given only when Monetag's server confirms the view.
import hmac, os, secrets, time
from flask import abort, jsonify, request
from flask_app import app, db, telegram_user, HOME
from extra import ADMIN

ZONE, REWARD, LIMIT = '12584344', 1, 10

def setup():
    c = db()
    with c:
        c.execute('CREATE TABLE IF NOT EXISTS banned (id INTEGER PRIMARY KEY)')
        c.execute('CREATE TABLE IF NOT EXISTS views (ymid TEXT PRIMARY KEY, user INTEGER, day TEXT, done INTEGER DEFAULT 0)')
    c.close()

setup()

def today():
    return time.strftime('%Y-%m-%d', time.gmtime())

def count(c, uid, day):
    return c.execute('SELECT COUNT(*) FROM views WHERE user=? AND day=? AND done=1', (uid, day)).fetchone()[0]

@app.route('/m/<action>', methods=['GET', 'POST'])
def sponsor(action):
    uid = telegram_user()['id']
    if action not in ('state', 'start') or (action == 'start' and request.method != 'POST'):
        abort(404)
    c, day = db(), today()
    if uid != ADMIN and c.execute('SELECT 1 FROM banned WHERE id=?', (uid,)).fetchone():
        c.close()
        abort(403)
    out = dict(done=count(c, uid, day), limit=LIMIT, reward=REWARD)
    if action == 'start':
        if out['done'] >= LIMIT:
            out['error'] = 'That is all for today. Come back tomorrow'
        else:
            out['ymid'] = secrets.token_hex(12)
            with c:
                c.execute('DELETE FROM views WHERE done=0 AND day<?', (day,))
                c.execute('INSERT INTO views (ymid, user, day) VALUES (?, ?, ?)', (out['ymid'], uid, day))
    c.close()
    return jsonify(out)

@app.route('/monetag/<key>')
def monetag(key):
    """Monetag's server calls this address after an ad. The key keeps others out."""
    with open(os.path.join(HOME, 'monetag_key.txt')) as f:
        if not hmac.compare_digest(key.encode(), f.read().strip().encode()):
            abort(403)
    if request.args.get('zone') != ZONE or request.args.get('reward') != 'valued':
        return 'ignored'
    c, day = db(), today()
    with c:
        v = c.execute('SELECT * FROM views WHERE ymid=? AND done=0', (request.args.get('ymid', ''),)).fetchone()
        # "done=0" in the update stops the same view being paid twice
        if v and count(c, v['user'], day) < LIMIT and c.execute(
                'UPDATE views SET done=1, day=? WHERE ymid=? AND done=0', (day, v['ymid'])).rowcount:
            c.execute('UPDATE users SET bal=bal+? WHERE id=?', (REWARD, v['user']))
    c.close()
    return 'ok'
PY
grep -qx 'import sponsor' ~/mysite/flask_app.py || printf '\nimport sponsor\n' >> ~/mysite/flask_app.py
cd ~/mysite
if ! python3 -c "import flask_app"; then
    sed -i '/^import sponsor$/d' flask_app.py
    echo 'NOT INSTALLED: send a screenshot of the lines above'
    exit 1
fi
echo 'SERVER OK'
touch /var/www/230emma_pythonanywhere_com_wsgi.py 2>/dev/null && echo 'SERVER RELOADED' || echo 'Now press Reload on the Web tab'
echo
echo 'COPY THIS POSTBACK URL INTO MONETAG (keep it secret):'
echo "https://230emma.pythonanywhere.com/monetag/$(cat ~/monetag_key.txt)?ymid={ymid}&zone={zone_id}&reward={reward_event_type}"
