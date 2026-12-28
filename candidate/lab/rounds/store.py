"""store.py STORE COMMAND ...: carries packed games from machine to machine.
STORE = git:W:N (in use): machine N has a branch of its own, claude/garchomp-games-N, that always holds ONE commit without a parent with the files that still wait; the training machine (N = 1) writes on its branch only the names it is done with (taken.txt), and each sender leaves those out of its next commit. Everything goes through a bare repository W/carry.git, pruned each time, so nothing piles up in the project's own clone.
`clear` empties this machine's branch at the end.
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
if kind == 'git':
    W, N = where.rsplit(':', 1); PRE = os.environ.get('GAMES_BRANCH', 'claude/garchomp-games-'); C = W + '/carry.git'; OUT = W + '/carry.out'; TAKEN = W + '/taken.txt'; os.makedirs(OUT, exist_ok=True); TRAIL = '\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_012Cc21XYDz7tqqmuCY71YFC'
    REPO = os.environ.get('HUBREPO') or subprocess.run(['git', '-C', os.path.dirname(os.path.abspath(__file__)), 'rev-parse', '--show-toplevel'], capture_output=True, text=True).stdout.strip()
    def git(*c, tries=1, repo=C, **k):
        for i in range(tries):
            try: return subprocess.run(['git', '-C', repo, *c], capture_output=True, check=True, timeout=900, **k).stdout
            except (subprocess.CalledProcessError, subprocess.TimeoutExpired) as e:
                err = (getattr(e, 'stderr', b'') or b'').decode()[-300:]
                if i + 1 < tries: time.sleep(4 * 2 ** i)
        print('git', c[0], 'failed:', err, file=sys.stderr); sys.exit(1)
    if not os.path.isdir(C): subprocess.run(['git', 'init', '-q', '--bare', C], check=True)
    URL = git('remote', 'get-url', 'origin', repo=REPO).decode().strip(); known = lambda: set(open(TAKEN).read().split()) if os.path.exists(TAKEN) else set()
    for k in ('user.name', 'user.email'):      # the same author as the project's own clone
        v = subprocess.run(['git', '-C', REPO, 'config', k], capture_output=True, text=True).stdout.strip()
        if v: git('config', k, v)
    def push(paths, msg):
        t = ''.join(f"100644 blob {git('hash-object', '-w', p).decode().strip()}\t{os.path.basename(p)}\n" for p in sorted(paths)); c = git('commit-tree', git('mktree', input=t.encode()).decode().strip(), '-m', msg + TRAIL).decode().strip()
        git('push', '-q', '-f', URL, f'{c}:refs/heads/{PRE}{N}', tries=5); git('update-ref', 'refs/mine', c); git('prune', '--expire=now')
    def fetch(n):
        """the branch of machine n, or nothing if it has none"""
        if not git('ls-remote', URL, f'refs/heads/{PRE}{n}', tries=4).strip(): return []
        git('-c', 'fetch.unpackLimit=1000', 'fetch', '-q', '--depth=1', '--no-tags', URL, f'+refs/heads/{PRE}{n}:refs/in/{n}', tries=4); return git('ls-tree', '--name-only', f'refs/in/{n}').decode().split()
    others = lambda: sorted({l.rsplit(PRE, 1)[1] for l in git('ls-remote', URL, f'refs/heads/{PRE}*', tries=4).decode().split('\n') if PRE in l} - {N})
    if cmd == 'names':
        done = known(); have = sorted({f for n in others() for f in fetch(n)} - done); git('prune', '--expire=now'); print('\n'.join(have))
    elif cmd == 'take':
        n, o = a; at = next((r for r in git('for-each-ref', '--format=%(refname)', 'refs/in/').decode().split() if n in git('ls-tree', '--name-only', r).decode().split()), None)
        if not at: sys.exit(f'{n} is not there')
        open(o + '.part', 'wb').write(git('cat-file', 'blob', f'{at}:{n}'))
        if not n.endswith(sha(o + '.part')): os.remove(o + '.part'); sys.exit(f'{n} arrived damaged')
        os.replace(o + '.part', o)
    elif cmd == 'drop':
        if a[0] not in known(): open(TAKEN, 'a').write(a[0] + '\n'); push([TAKEN], 'Training games: names that have arrived')
    elif cmd == 'send':
        f, n = a; assert n.endswith(sha(f)), 'the name must end with the checksum'; gone = set(git('cat-file', 'blob', 'refs/in/1:taken.txt').decode().split()) if 'taken.txt' in fetch(1) else set()
        for x in os.listdir(OUT):
            if x in gone or x.endswith('.part'): os.remove(f'{OUT}/{x}')
        if n not in gone: shutil.copy(f, f'{OUT}/{n}.part'); os.replace(f'{OUT}/{n}.part', f'{OUT}/{n}')
        if os.listdir(OUT): push([f'{OUT}/{x}' for x in os.listdir(OUT)], 'Training games on their way (temporary)')
    elif cmd == 'clear':      # these sessions may replace a branch but not delete it: leaves one line in it, so that no game stays
        for x in os.listdir(OUT): os.remove(f'{OUT}/{x}')
        open(W + '/README.md', 'w').write('Empty. This branch carried training games between machines and can be deleted.\n'); push([W + '/README.md'], 'Training games: empty, can be deleted')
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
