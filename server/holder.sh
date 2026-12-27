set -e
[ -f ~/flask_app.py.before-holder ] || cp ~/mysite/flask_app.py ~/flask_app.py.before-holder
cat > ~/mysite/holder.py <<'PY'
import base64, json, sqlite3, time, urllib.error, urllib.request
from flask import abort, jsonify, request
from flask_app import app, db, telegram_user
from extra import ADMIN

BONUS = 20      # MRH per day
MIN_TON = 1     # at least this many TON ...
MIN_USDT = 1    # ... or this many USDT
USDT = '0:b113a994b5024a16719f69139328eb759596c38a25f59028b146fecdc3621dfe'
API = 'https://tonapi.io/v2/accounts/'

def setup():
    c = db()
    with c:
        c.execute('CREATE TABLE IF NOT EXISTS banned (id INTEGER PRIMARY KEY)')
        c.execute('CREATE TABLE IF NOT EXISTS holder_wallets (wallet TEXT PRIMARY KEY, user INTEGER)')
        c.execute('CREATE TABLE IF NOT EXISTS holder_claims (user INTEGER, day TEXT, UNIQUE(user, day))')
    c.close()

setup()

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

def get(path):
    req = urllib.request.Request(API + path, headers={'User-Agent': 'MRHMining/1.0', 'Accept': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        if e.code == 404:   # empty wallet, or no USDT
            return {}
        raise

def holds(wallet):
    if int(get(wallet).get('balance', 0)) >= MIN_TON * 10 ** 9:
        return True
    time.sleep(1.1)     # the free balance service allows about one question a second
    return int(get(wallet + '/jettons/' + USDT).get('balance', 0)) >= MIN_USDT * 10 ** 6

def today():
    return time.strftime('%Y-%m-%d', time.gmtime())

@app.route('/h/state')
def holder_state():
    uid = telegram_user()['id']
    c = db()
    u = c.execute('SELECT wallet FROM users WHERE id=?', (uid,)).fetchone()
    done = c.execute('SELECT 1 FROM holder_claims WHERE user=? AND day=?', (uid, today())).fetchone()
    c.close()
    return jsonify(wallet=bool(u and u['wallet']), today=bool(done), bonus=BONUS)

@app.route('/h/claim', methods=['POST'])
def holder_claim():
    uid = telegram_user()['id']
    day = today()
    c = db()
    u = c.execute('SELECT wallet FROM users WHERE id=?', (uid,)).fetchone()
    wallet = raw(u['wallet']) if u and u['wallet'] else ''
    owner = c.execute('SELECT user FROM holder_wallets WHERE wallet=?', (wallet,)).fetchone()
    done = c.execute('SELECT 1 FROM holder_claims WHERE user=? AND day=?', (uid, day)).fetchone()
    blocked = uid != ADMIN and c.execute('SELECT 1 FROM banned WHERE id=?', (uid,)).fetchone()
    c.close()
    if blocked:
        abort(403)
    if not wallet:
        return jsonify(error='Connect your wallet first (Profile page)')
    if done:
        return jsonify(error='Already claimed today')
    if owner and owner['user'] != uid:
        return jsonify(error='This wallet is already used by another account')
    try:
        rich = holds(wallet)
    except (OSError, ValueError):
        return jsonify(error='Could not check your wallet now. Try again in a minute')
    if not rich:
        return jsonify(error=f'Your wallet needs at least {MIN_TON} TON or {MIN_USDT} USDT')
    c = db()
    out = {}
    with c:
        c.execute('INSERT OR IGNORE INTO holder_wallets VALUES (?, ?)', (wallet, uid))
        if c.execute('SELECT user FROM holder_wallets WHERE wallet=?', (wallet,)).fetchone()['user'] != uid:
            out['error'] = 'This wallet is already used by another account'
        else:
            try:
                c.execute('INSERT INTO holder_claims VALUES (?, ?)', (uid, day))
                c.execute('UPDATE users SET bal=bal+? WHERE id=?', (BONUS, uid))
            except sqlite3.IntegrityError:
                out['error'] = 'Already claimed today'
    c.close()
    return jsonify(out)
PY
grep -qx 'import holder' ~/mysite/flask_app.py || printf '\nimport holder\n' >> ~/mysite/flask_app.py
cd ~/mysite && python3 -c "import flask_app; print('SERVER OK')"
python3 -c "
import holder
try:
    holder.get(holder.USDT); print('BALANCE CHECK OK')
except Exception as e:
    print('BALANCE CHECK PROBLEM:', e)
"
touch /var/www/230emma_pythonanywhere_com_wsgi.py 2>/dev/null && echo 'SERVER RELOADED' || echo 'Now press Reload on the Web tab'
