set -e
[ -s ~/mysite/sponsor.py ] || { echo 'NOT INSTALLED: sponsor.py is missing'; exit 1; }
cp ~/mysite/flask_app.py ~/flask_app.py.before-adlist
cat > ~/mysite/adlist.py <<'PY'
# Admin only: who tapped "Watch a sponsored ad" and who completed it.
import time
from flask import abort, jsonify, request
from flask_app import app, db, telegram_user
from extra import ADMIN

def setup():
    c = db()
    with c:
        c.execute('CREATE TABLE IF NOT EXISTS unames (id INTEGER PRIMARY KEY, username TEXT)')
    c.close()

setup()

@app.before_request
def remember_username():
    """The users table only has first names, so note the @username when someone opens the app."""
    if request.method == 'OPTIONS' or not (request.path == '/api/me' or request.path.startswith('/m/')):
        return
    u = telegram_user()
    c = db()
    with c:
        c.execute('INSERT OR REPLACE INTO unames (id, username) VALUES (?, ?)', (u['id'], u.get('username', '')))
    c.close()

@app.route('/al/list')
def ad_list():
    if telegram_user()['id'] != ADMIN:
        abort(403)
    c = db()

    def rows(where, args=()):
        return [dict(r) for r in c.execute(
            'SELECT v.user AS id, u.name AS name, n.username AS username, COUNT(*) AS clicked, SUM(v.done) AS done '
            'FROM views v LEFT JOIN users u ON u.id=v.user LEFT JOIN unames n ON n.id=v.user '
            'WHERE ' + where + ' GROUP BY v.user ORDER BY done DESC, clicked DESC LIMIT 200', args)]

    out = dict(today=rows('v.day=?', (time.strftime('%Y-%m-%d', time.gmtime()),)), all=rows('v.done=1'))
    c.close()
    return jsonify(out)
PY
grep -qx 'import adlist' ~/mysite/flask_app.py || printf '\nimport adlist\n' >> ~/mysite/flask_app.py
cd ~/mysite
if ! python3 -c "import flask_app"; then
    sed -i '/^import adlist$/d' flask_app.py
    echo 'NOT INSTALLED: send a screenshot of the lines above'
    exit 1
fi
echo 'SERVER OK'
touch /var/www/230emma_pythonanywhere_com_wsgi.py 2>/dev/null && echo 'SERVER RELOADED' || echo 'Now press Reload on the Web tab'
