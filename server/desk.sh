set -e
[ -f ~/flask_app.py.before-desk ] || cp ~/mysite/flask_app.py ~/flask_app.py.before-desk
cat > ~/mysite/paydesk.py <<'PY'
# Extra help for the Payouts page: warnings, totals, backup, and messages to users.
import base64, json, os, sqlite3, tempfile, time, urllib.request, uuid
from flask import abort, jsonify, request
from flask_app import app, db, telegram_user, HOME
from extra import ADMIN

FEE, USD = 70, 0.0008

def raw(address):
    """One spelling for every way of writing the same wallet, or '' if it is not one."""
    try:
        if ':' in address:
            wc, part = address.split(':')
            return '%d:%s' % (int(wc), bytes.fromhex(part).hex()) if len(part) == 64 else ''
        b = base64.urlsafe_b64decode(address.replace('+', '-').replace('/', '_'))
        if len(b) != 36:
            return ''
        return '%d:%s' % (int.from_bytes(b[1:2], 'big', signed=True), b[2:34].hex())
    except ValueError:
        return ''

def setup():
    c = db()
    with c:
        c.execute('CREATE TABLE IF NOT EXISTS paid_at (withdrawal INTEGER PRIMARY KEY, at INTEGER)')
        c.execute('CREATE TABLE IF NOT EXISTS told (withdrawal INTEGER PRIMARY KEY)')
    c.close()

setup()

def token():
    return open(os.path.join(HOME, 'token.txt')).read().strip()

def telegram(method, body, kind):
    req = urllib.request.Request(f'https://api.telegram.org/bot{token()}/{method}', body, {'Content-Type': kind})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.load(r).get('ok')

@app.after_request
def tell_user(response):
    """After Mark paid or Reject, send the person one message from the bot."""
    if request.path not in ('/r/paid', '/r/reject') or request.method != 'POST' or response.status_code != 200:
        return response
    wid = request.args.get('id', 0, type=int)
    c = db()
    with c:
        w = c.execute('SELECT * FROM withdrawals WHERE id=?', (wid,)).fetchone()
        new = w and w['status'] != 'pending' and c.execute('INSERT OR IGNORE INTO told VALUES (?)', (wid,)).rowcount
        if new and w['status'] == 'paid':
            c.execute('INSERT OR IGNORE INTO paid_at VALUES (?, ?)', (wid, int(time.time())))
    c.close()
    if new:
        net = w['amount'] - FEE
        text = (f'✅ Your withdrawal was paid: {net:g} MRH (${net * USD:.2f}) sent in TON to your wallet.'
                if w['status'] == 'paid' else
                f'❌ Your withdrawal was rejected. {w["amount"]:g} MRH is back in your balance.')
        try:
            telegram('sendMessage', json.dumps({'chat_id': w['user'], 'text': text}).encode(), 'application/json')
        except (OSError, ValueError):
            pass    # the person has not allowed the bot to write, or Telegram is busy
    return response

def admin_only():
    if telegram_user()['id'] != ADMIN:
        abort(403)

@app.route('/q/info')
def pay_info():
    admin_only()
    now = int(time.time())
    c = db()
    rows = c.execute('SELECT w.*, u.joined, p.at AS paid_time FROM withdrawals w JOIN users u ON u.id=w.user '
                     'LEFT JOIN paid_at p ON p.withdrawal=w.id').fetchall()
    owners = {}
    for r in c.execute('SELECT id AS user, wallet FROM users UNION SELECT user, wallet FROM withdrawals'):
        key = raw(r['wallet'] or '')
        if key:
            owners.setdefault(key, set()).add(r['user'])
    names = {r['id']: r['name'] for r in c.execute('SELECT id, name FROM users')}
    items, week, total = {}, [0, 0.0], [0, 0.0]
    for r in rows:
        uid, usd = r['user'], (r['amount'] - FEE) * USD
        if r['status'] == 'paid':
            total[0] += 1
            total[1] += usd
            # older payments have no saved time, so their request day is used
            when = r['paid_time'] or time.mktime(time.strptime(r['day'], '%Y-%m-%d'))
            if when > now - 7 * 86400:
                week[0] += 1
                week[1] += usd
        others = sorted(owners.get(raw(r['wallet'] or ''), set()) - {uid})
        items[r['id']] = dict(
            days=max(0, int((now - r['joined']) // 86400)) if r['joined'] else None,
            friends=c.execute('SELECT COUNT(*) FROM users WHERE ref=?', (uid,)).fetchone()[0],
            paid=sum(1 for x in rows if x['user'] == uid and x['status'] == 'paid' and x['id'] != r['id']),
            same=[f'{names.get(o) or "?"} ({o})' for o in others[:5]])
    c.close()
    return jsonify(items=items, week=week, total=total)

@app.route('/q/backup', methods=['POST'])
def backup():
    admin_only()
    with tempfile.TemporaryDirectory() as folder:
        path = os.path.join(folder, 'mrh.db')
        source, copy = db(), sqlite3.connect(path)
        source.backup(copy)
        copy.close()
        source.close()
        with open(path, 'rb') as f:
            data = f.read()
    mark = uuid.uuid4().hex
    name = 'mrh-backup-' + time.strftime('%Y-%m-%d-%H%M', time.gmtime()) + '.db'
    part = lambda head: f'--{mark}\r\nContent-Disposition: form-data; {head}\r\n\r\n'.encode()
    body = (part('name="chat_id"') + str(ADMIN).encode() + b'\r\n'
            + part('name="caption"') + 'MRH database backup. Keep it private.'.encode() + b'\r\n'
            + part(f'name="document"; filename="{name}"\r\nContent-Type: application/octet-stream') + data
            + f'\r\n--{mark}--\r\n'.encode())
    try:
        ok = telegram('sendDocument', body, 'multipart/form-data; boundary=' + mark)
    except (OSError, ValueError):
        ok = False
    return jsonify({} if ok else {'error': 'Could not send the backup. Try again in a minute.'})
PY
grep -qx 'import paydesk' ~/mysite/flask_app.py || printf '\nimport paydesk\n' >> ~/mysite/flask_app.py
cd ~/mysite
if ! python3 -c "import flask_app"; then
    sed -i '/^import paydesk$/d' flask_app.py
    echo 'NOT INSTALLED: send a screenshot of the lines above'
    exit 1
fi
echo 'SERVER OK'
touch /var/www/230emma_pythonanywhere_com_wsgi.py 2>/dev/null && echo 'SERVER RELOADED' || echo 'Now press Reload on the Web tab'
