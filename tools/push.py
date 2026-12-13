#!/usr/bin/env python3
"""يدفع الملفات المعدّلة حديثاً إلى GitHub عبر Contents API (بدون git remote).
الاستخدام: python3 tools/push.py [دقائق]"""
import json, base64, urllib.request, os, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
TOK = open('/home/sandbox/.vault/github-pat-39b78a/password').read().strip()
OWNER, REPO = 'Elsayed1334', 'itqan-quiz'
minutes = int(sys.argv[1]) if len(sys.argv) > 1 else 10
cutoff = time.time() - minutes * 60

def api(path, data=None, method='GET'):
    req = urllib.request.Request('https://api.github.com' + path,
        data=json.dumps(data).encode() if data is not None else None, method=method,
        headers={'Authorization': 'Bearer ' + TOK, 'Accept': 'application/vnd.github+json',
                 'Content-Type': 'application/json', 'User-Agent': 'instinct'})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return r.status, json.loads(r.read().decode() or '{}')
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode() or '{}')

skip_dirs = {'node_modules', '.git', 'shots', 'shots2', 'shots3', 'final', 'final2', 'duel', 'android', '.github'}
targets = []
for base, dirs, files in os.walk('.'):
    dirs[:] = [d for d in dirs if d not in skip_dirs]
    for f in files:
        p = os.path.join(base, f).lstrip('./')
        if p.endswith(('.png', '.jpg')) and not p.startswith('assets/'):
            continue
        if p in ('shot.js', 'final.js', 'check.js', 'sess.js', 'v3.js', 'duel-test.js', 'probe.js', 'shot-home.js'):
            continue
        if os.path.getmtime(p) >= cutoff:
            targets.append(p)
targets.sort()
for f in targets:
    st, j = api(f'/repos/{OWNER}/{REPO}/contents/{f}')
    payload = {'message': 'تحديث: ' + f, 'content': base64.b64encode(open(f, 'rb').read()).decode()}
    if st == 200:
        payload['sha'] = j.get('sha')
    st, j = api(f'/repos/{OWNER}/{REPO}/contents/{f}', payload, 'PUT')
    print(f, st, (j.get('message') or '')[:60])
print('pushed', len(targets), 'files')
