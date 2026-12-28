set -e
cat > ~/mysite/webapp.py <<'PY'
# Serves a copy of the app from this server, kept up to date from GitHub.
import os, time, urllib.request
from flask import abort, redirect, request, send_from_directory
from flask_app import app, HOME

GITHUB = 'https://raw.githubusercontent.com/balogunemma090-png/mrh/main/'
OLD = 'https://balogunemma090-png.github.io/mrh/'
NEW = 'https://230emma.pythonanywhere.com/app/'
FOLDER = os.path.join(HOME, 'webapp')
# name: seconds before looking for a newer copy
FILES = {'index.html': 60, 'app.js': 60, 'tonconnect-manifest.json': 3600,
         'welcome.jpg': 86400, 'logo.png': 86400, 'icon.png': 86400}
checked = {}

def fetch(name):
    path = os.path.join(FOLDER, name)
    have = os.path.exists(path)
    if have and time.time() - checked.get(name, 0) < FILES[name]:
        return
    checked[name] = time.time()
    try:
        with urllib.request.urlopen(GITHUB + name, timeout=10) as r:
            data = r.read()
    except OSError:
        if have:
            return      # keep serving the copy we have
        raise
    if name in ('app.js', 'tonconnect-manifest.json'):
        data = data.replace(OLD.encode(), NEW.encode())
    os.makedirs(FOLDER, exist_ok=True)
    with open(path + '.new', 'wb') as f:
        f.write(data)
    os.replace(path + '.new', path)

@app.route('/app')
def app_slash():
    return redirect('/app/?' + request.query_string.decode())

@app.route('/app/', defaults={'name': 'index.html'})
@app.route('/app/<name>')
def app_file(name):
    if name not in FILES:
        abort(404)
    fetch(name)
    # pages and code are always re-checked; pictures are kept for a day
    return send_from_directory(FOLDER, name, max_age=86400 if FILES[name] == 86400 else 0)
PY
grep -qx 'import webapp' ~/mysite/flask_app.py || printf '\nimport webapp\n' >> ~/mysite/flask_app.py
cd ~/mysite
python3 -c "
import webapp
for name in webapp.FILES:
    webapp.fetch(name)
print('APP COPIED')
"
# the welcome message button should open the new address too
[ -f ~/v.py.before-webapp ] || cp v.py ~/v.py.before-webapp
sed -i "s#^SITE = .*#SITE = 'https://230emma.pythonanywhere.com/app/'#" v.py
python3 -c "import flask_app; print('SERVER OK')"
touch /var/www/230emma_pythonanywhere_com_wsgi.py 2>/dev/null && echo 'SERVER RELOADED' || echo 'Now press Reload on the Web tab'
