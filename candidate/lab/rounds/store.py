"""store.py STORE COMMAND ...: carries packed games from machine to machine without git. STORE = dir:/PATH (trials) or draft:OWNER/REPO:ID, a DRAFT release: only people who may write to the repository see it, it has no tag, its files can be deleted one by one. The release is made by hand, after the owner's yes; nothing is sent if it isn't a draft (the desktop app takes the newest published release for its update).
send FILE NAME: goes up as NAME; if the upload broke off, the half file is deleted and sent again. names: all complete files. take NAME OUT: down, checked against the 16 letters of sha256 that every name ends with. drop NAME: deletes it."""
import sys, os, subprocess, json, hashlib, shutil, time
st, cmd, *a = sys.argv[1:]; kind, _, where = st.partition(':'); sha = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest()[:16]
def gh(*c, out=None, tries=5):
    for i in range(tries):
        r = subprocess.run(['gh', 'api', *c], stdout=open(out, 'wb') if out else subprocess.PIPE, stderr=subprocess.PIPE)
        if r.returncode == 0: return None if out else r.stdout
        if i + 1 < tries: time.sleep(3 * 2 ** i)
    print('gh failed', r.stderr.decode()[-300:], file=sys.stderr); sys.exit(1)
if kind == 'draft':
    repo, rid = where.split(':')
    def files():
        r = []; p = 1
        while True:
            x = json.loads(gh(f'repos/{repo}/releases/{rid}/assets?per_page=100&page={p}')); r += x; p += 1
            if len(x) < 100: return {f['name']: f for f in r}
if cmd == 'names': print('\n'.join(sorted(n for n in os.listdir(where) if not n.endswith('.part')) if kind == 'dir' else sorted(n for n, f in files().items() if f['state'] == 'uploaded')))
elif cmd == 'send':
    f, n = a; assert n.endswith(sha(f)), 'the name must end with the checksum'
    if kind == 'dir': shutil.copy(f, f'{where}/{n}.part'); os.replace(f'{where}/{n}.part', f'{where}/{n}'); sys.exit()
    for i in range(4):
        r = json.loads(gh(f'repos/{repo}/releases/{rid}'))
        if not r['draft']: sys.exit('not a draft release: nothing sent')
        h = files().get(n)
        if h and h['state'] == 'uploaded' and h['size'] == os.path.getsize(f): sys.exit()
        if h: gh('-X', 'DELETE', f'repos/{repo}/releases/assets/{h["id"]}')
        subprocess.run(['gh', 'api', '-X', 'POST', '-H', 'Content-Type: application/octet-stream', '--input', f, f'https://uploads.github.com/repos/{repo}/releases/{rid}/assets?name={n}'], capture_output=True); time.sleep(2 * i)
    h = files().get(n); sys.exit(0 if h and h['state'] == 'uploaded' and h['size'] == os.path.getsize(f) else f'{n} could not be sent')
elif cmd == 'take':
    n, o = a
    if kind == 'dir': shutil.copy(f'{where}/{n}', o + '.part')
    else: gh('-H', 'Accept: application/octet-stream', f'repos/{repo}/releases/assets/{files()[n]["id"]}', out=o + '.part')
    if not n.endswith(sha(o + '.part')): os.remove(o + '.part'); sys.exit(f'{n} arrived damaged')
    os.replace(o + '.part', o)
elif cmd == 'drop':
    if kind == 'dir': os.path.exists(f'{where}/{a[0]}') and os.remove(f'{where}/{a[0]}')
    else: h = files().get(a[0]); h and gh('-X', 'DELETE', f'repos/{repo}/releases/assets/{h["id"]}')
