"""store.py STORE COMMAND ...: carries packed games from machine to machine.
STORE = own:W:N (in use): machine N sends its files on the branch it already has, claude/garchomp-helper-N (one commit, replaced each time by ../swarm/hub.py), in swarm/games/. The training machine (N = 1) fetches them into a bare repository W/carry.git, pruned each time, and writes the names it is done with on its own branch (swarm/taken.txt); each sender then leaves those out of its next commit.
`clear` takes all games off this machine's branch at the end.
STORE = dir:/PATH (trials) or draft:OWNER/REPO:ID (refused to these sessions, Dec 27), a DRAFT release: only people who may write to the repository see it, it has no tag, its files can be deleted one by one. The release is made by hand, after the owner's yes; nothing is sent if it isn't a draft (the desktop app takes the newest published release for its update).
send FILE NAME: goes up as NAME; if the upload broke off, the half file is deleted and sent again. names: all complete files. take NAME OUT: down, checked against the 16 letters of sha256 that every name ends with. drop NAME: deletes it."""
import sys, os, subprocess, json, hashlib, shutil, time
st, cmd, *a = sys.argv[1:]; kind, _, where = st.partition(':'); sha = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest()[:16]
def gh(*c, out=None, tries=5):
    for i in range(tries):
        r = subprocess.run(['gh', 'api', *c], stdout=open(out, 'wb') if out else subprocess.PIPE, stderr=subprocess.PIPE)
        if r.returncode == 0: return None if out else r.stdout
        if i + 1 < tries: time.sleep(3 * 2 ** i)
    print('gh failed', r.stderr.decode()[-300:], file=sys.stderr); sys.exit(1)
if kind == 'own':
    W, N = where.rsplit(':', 1); PRE = os.environ.get('HELPERS', 'claude/garchomp-helper-'); C = W + '/carry.git'; K = W + '/keep'; OUT = K + '/games'; TAKEN = K + '/taken.txt'; os.makedirs(K, exist_ok=True); HERE = os.path.dirname(os.path.abspath(__file__))
    REPO = os.environ.get('HUBREPO') or subprocess.run(['git', '-C', HERE, 'rev-parse', '--show-toplevel'], capture_output=True, text=True).stdout.strip()
    def git(*c, tries=1, repo=C):
        for i in range(tries):
            try: return subprocess.run(['git', '-C', repo, *c], capture_output=True, check=True, timeout=900).stdout
            except (subprocess.CalledProcessError, subprocess.TimeoutExpired) as e:
                err = (getattr(e, 'stderr', b'') or b'').decode()[-300:]
                if i + 1 < tries: time.sleep(4 * 2 ** i)
        print('git', c[0], 'failed:', err, file=sys.stderr); sys.exit(1)
    if not os.path.isdir(C): subprocess.run(['git', 'init', '-q', '--bare', C], check=True)
    URL = git('remote', 'get-url', 'origin', repo=REPO).decode().strip(); known = lambda: set(open(TAKEN).read().split()) if os.path.exists(TAKEN) else set()
    def push():      # hub.py puts everything in W/keep on this machine's own branch, as one commit
        r = subprocess.run(['python3', HERE + '/../swarm/hub.py', W, REPO, PRE + N, PRE + N, 'put'], capture_output=True, text=True)
        if r.returncode: print(r.stdout[-300:], r.stderr[-300:], file=sys.stderr); sys.exit(1)
    def fetch(n): git('-c', 'fetch.unpackLimit=1000', 'fetch', '-q', '--depth=1', '--no-tags', URL, f'+refs/heads/{PRE}{n}:refs/in/{n}', tries=4)
    ls = lambda r, d: [x.rsplit('/', 1)[1] for x in git('ls-tree', '--name-only', r, d).decode().split()]
    if cmd == 'names':
        done = known(); have = set()
        for n in sorted({l.rsplit(PRE, 1)[1] for l in git('ls-remote', URL, f'refs/heads/{PRE}*', tries=4).decode().split('\n') if PRE in l} - {N}): fetch(n); have |= set(ls(f'refs/in/{n}', 'swarm/games/'))
        git('prune', '--expire=now'); print('\n'.join(sorted(have - done)))
    elif cmd == 'take':
        n, o = a; at = next((r for r in git('for-each-ref', '--format=%(refname)', 'refs/in/').decode().split() if n in ls(r, 'swarm/games/')), None)
        if not at: sys.exit(f'{n} is not there')
        open(o + '.part', 'wb').write(git('cat-file', 'blob', f'{at}:swarm/games/{n}'))
        if not n.endswith(sha(o + '.part')): os.remove(o + '.part'); sys.exit(f'{n} arrived damaged')
        os.replace(o + '.part', o)
    elif cmd == 'drop':
        if a[0] not in known(): open(TAKEN, 'a').write(a[0] + '\n'); push()
    elif cmd == 'send':
        f, n = a; assert n.endswith(sha(f)), 'the name must end with the checksum'; os.makedirs(OUT, exist_ok=True); fetch(1); gone = set(git('cat-file', 'blob', 'refs/in/1:swarm/taken.txt').decode().split()) if 'taken.txt' in ls('refs/in/1', 'swarm/') else set()
        for x in os.listdir(OUT):
            if x in gone: os.remove(f'{OUT}/{x}')
        if n not in gone: shutil.copy(f, f'{W}/{n}.part'); os.replace(f'{W}/{n}.part', f'{OUT}/{n}')
        push(); git('prune', '--expire=now')
    elif cmd == 'clear': shutil.rmtree(OUT, ignore_errors=True); push()
    sys.exit()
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
