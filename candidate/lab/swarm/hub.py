"""hub.py W REPO MYBRANCH BRANCHES COMMAND ...: carries files between machines through GitHub. Every machine has one branch that always holds ONE commit without a parent, so old weights don't pile up in anybody's clone.
send NAME ROUND: this machine's changes of that round. wait NAME ROUND: fetches BRANCHES (commas) until all --parts are there; gives up after an hour (going on without a late machine comes with the real run).
put FILE...: results that stay on the branch. status TEXT: one line with the time."""
import sys, os, subprocess, time, glob, shutil, fcntl
W, REPO, MY, BR, cmd, *a = sys.argv[1:]; K = W + '/keep'; X = W + '/x'; os.makedirs(K, exist_ok=True); IX = W + '/hub.index'; TRAIL = '\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_012Cc21XYDz7tqqmuCY71YFC'
def git(*c, **k): return subprocess.run(['git', '-C', REPO, *c], capture_output=True, check=True, env={**os.environ, 'GIT_INDEX_FILE': IX}, **k).stdout
def push(msg):
    lk = open(W + '/hub.lock', 'w'); fcntl.flock(lk, fcntl.LOCK_EX)      # the half-hourly status line and the trainer must not push at once
    if os.path.exists(IX): os.remove(IX)
    for f in sorted(glob.glob(K + '/**', recursive=True)):
        if os.path.isfile(f): h = git('hash-object', '-w', f).decode().strip(); git('update-index', '--add', '--cacheinfo', f'100644,{h},swarm/{os.path.relpath(f, K)}')
    c = git('commit-tree', git('write-tree').decode().strip(), '-m', msg + TRAIL).decode().strip()
    for i in range(6):
        try: git('push', '-q', '-f', 'origin', f'{c}:refs/heads/{MY}'); return
        except subprocess.CalledProcessError as e: err = e.stderr.decode()[-300:]; time.sleep(5 * 2 ** i)
    print('push failed', err); sys.exit(1)
def fetch(b):
    for i in range(4):
        try: git('fetch', '-q', '--depth=1', 'origin', f'+refs/heads/{b}:refs/hub/{b}'); return git('ls-tree', '-r', '--name-only', f'refs/hub/{b}').decode().split('\n')
        except subprocess.CalledProcessError: time.sleep(3 * 2 ** i)
    return []
if cmd == 'send':
    n, r = a[0], int(a[1]); D = K + '/x'; os.makedirs(D, exist_ok=True)      # the last round stays too: another machine may not have fetched it yet
    for f in glob.glob(f'{D}/*.npy'):
        if not os.path.basename(f).startswith((f'{n}.{r}.', f'{n}.{r - 1}.')): os.remove(f)
    for f in glob.glob(f'{X}/{n}.{r}.[0-9]*.npy'):
        if not f.endswith('.tmp.npy'): shutil.copy(f, D)
    push(f'Self-play helper: weights of round {r}')
elif cmd == 'wait':
    n, r, parts = a[0], int(a[1]), int(os.environ.get('PARTS', 8)); t0 = time.time(); have = {}
    while True:
        for b in BR.split(','):
            for f in fetch(b):
                k = os.path.basename(f)
                if k.startswith(f'{n}.{r}.') and k not in have: have[k] = git('show', f'refs/hub/{b}:{f}')
        if len(have) >= parts: break
        # late machines: not needed for the test on two helpers, where all parts are on one; the agreement on one set comes with the real run
        if time.time() - t0 > 3600: print('parts missing after an hour:', sorted(have)); sys.exit(1)
        time.sleep(10)
    for k, v in have.items(): open(f'{X}/{k}.in', 'wb').write(v); os.replace(f'{X}/{k}.in', f'{X}/{k}')
elif cmd == 'put':
    for f in a: shutil.copy(f, K)
    push('Self-play helper: results')
elif cmd == 'status': open(K + '/status.txt', 'a').write(time.strftime('%m-%d %H:%M ', time.gmtime()) + ' '.join(a) + '\n'); push('Self-play helper: status')
elif cmd == 'get':      # get BRANCH NAME OUT: waits for a result of another machine
    b, n, o = a
    while f'swarm/{n}' not in fetch(b): time.sleep(60)
    open(o, 'wb').write(git('show', f'refs/hub/{b}:swarm/{n}'))
