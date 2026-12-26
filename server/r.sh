set -e
cat > ~/mysite/r.py <<'MRH_PY'
import json, os, re, urllib.error, urllib.parse, urllib.request
from flask import abort, jsonify, request
from flask_app import app, db, telegram_user, HOME
from extra import ADMIN

def setup():
    c = db()
    with c:
        c.execute('CREATE TABLE IF NOT EXISTS proofs (tx TEXT PRIMARY KEY, withdrawal INTEGER UNIQUE)')
        c.execute('CREATE TABLE IF NOT EXISTS posted (withdrawal INTEGER PRIMARY KEY)')
    c.close()

setup()

def read(name):
    try:
        with open(os.path.join(HOME, name)) as f:
            return f.read().strip()
    except OSError:
        return ''

def post(text):
    """Send to the channel. Returns '' when it worked, else the reason."""
    channel = read('channel.txt')
    if not channel:
        return 'channel.txt is empty'
    data = urllib.parse.urlencode({'chat_id': channel, 'text': text}).encode()
    try:
        with urllib.request.urlopen('https://api.telegram.org/bot' + read('token.txt') + '/sendMessage', data, timeout=15):
            return ''
    except urllib.error.HTTPError as e:
        try:
            return json.load(e)['description']
        except (ValueError, KeyError):
            return 'Telegram error %d' % e.code
    except OSError:
        return 'Could not reach Telegram'

def message(c, wid):
    w = c.execute('SELECT w.*, u.name, p.tx FROM withdrawals w JOIN users u ON u.id=w.user '
                  'LEFT JOIN proofs p ON p.withdrawal=w.id WHERE w.id=?', (wid,)).fetchone()
    wallet = f"{w['wallet'][:6]}...{w['wallet'][-6:]}"
    if w['status'] == 'rejected':
        return (f"❌ MRH withdrawal rejected\n\nUser: {w['name']}\nAmount: {int(w['amount'])} MRH (returned to balance)\n"
                f"Wallet: {wallet}")
    amount = int(w['amount'] - 70)
    return (f"✅ MRH withdrawal paid\n\nUser: {w['name']}\nAmount: {amount} MRH (about ${amount * 0.0008:.2f} in TON)\n"
            f"Wallet: {wallet}\n\nTransaction: https://tonviewer.com/transaction/{w['tx']}")

def send(wid):
    c = db()
    error = post(message(c, wid))
    if not error:
        with c:
            c.execute('INSERT OR IGNORE INTO posted VALUES (?)', (wid,))
    c.close()
    return {'error': 'Saved, but not sent to the channel: ' + error} if error else {}

def tx_of(text):
    found = re.search(r'(?<![0-9a-fA-F])[0-9a-fA-F]{64}(?![0-9a-fA-F])', text)
    return found[0].lower() if found else ''

@app.before_request
def old_buttons_off():
    if request.path in ('/w/paid', '/w/reject') and request.method == 'POST':
        abort(404)

@app.route('/r/<action>', methods=['GET', 'POST'])
def proof(action):
    if telegram_user()['id'] != ADMIN:
        abort(403)
    post_method = request.method == 'POST'
    wid, tx = request.args.get('id', 0, type=int), tx_of(request.args.get('tx', ''))
    c, out, ready = db(), {}, False
    with c:
        w = c.execute('SELECT * FROM withdrawals WHERE id=?', (wid,)).fetchone()
        used = tx and c.execute('SELECT 1 FROM proofs WHERE tx=? AND withdrawal<>?', (tx, wid)).fetchone()
        has_proof = c.execute('SELECT 1 FROM proofs WHERE withdrawal=?', (wid,)).fetchone()
        if action == 'list':
            out = {'sent': [r[0] for r in c.execute('SELECT withdrawal FROM posted')],
                   'proof': [r[0] for r in c.execute('SELECT withdrawal FROM proofs')]}
        elif not post_method or action not in ('paid', 'reject', 'retry'):
            abort(404)
        elif not w:
            out['error'] = 'Request not found'
        elif action == 'reject':
            if c.execute('UPDATE withdrawals SET status="rejected" WHERE id=? AND status="pending"', (wid,)).rowcount:
                c.execute('UPDATE users SET bal=bal+? WHERE id=?', (w['amount'], w['user']))
                ready = True
            else:
                out['error'] = 'This request is not waiting any more'
        elif action == 'retry' and c.execute('SELECT 1 FROM posted WHERE withdrawal=?', (wid,)).fetchone():
            out['error'] = 'Already sent to the channel'
        elif action == 'retry' and w['status'] == 'rejected':
            ready = True
        elif action == 'retry' and w['status'] == 'paid' and has_proof:
            ready = True
        elif not tx:
            out['error'] = 'Paste the Tonviewer link of the payment you sent'
        elif used:
            out['error'] = 'This transaction was already used for another payment'
        elif (action == 'paid' and c.execute('UPDATE withdrawals SET status="paid" WHERE id=? AND status="pending"', (wid,)).rowcount) \
                or (action == 'retry' and w['status'] == 'paid'):
            c.execute('INSERT INTO proofs VALUES (?, ?)', (tx, wid))
            ready = True
        else:
            out['error'] = 'This request is not waiting any more'
    c.close()
    if ready:
        out = send(wid)
    return jsonify(out)
MRH_PY
grep -qx 'import r' ~/mysite/flask_app.py || printf '\nimport r\n' >> ~/mysite/flask_app.py
cd ~/mysite && python3 -c "import flask_app; print('SERVER OK')"
[ -s ~/channel.txt ] && echo "Channel: $(cat ~/channel.txt)" || echo 'CHANNEL NOT SET YET'
touch /var/www/230emma_pythonanywhere_com_wsgi.py 2>/dev/null && echo 'SERVER RELOADED' || echo 'Now press Reload on the Web tab'
