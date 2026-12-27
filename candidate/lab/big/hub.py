"""hub.py W REPO MYBRANCH BRANCHES COMMAND ...: carries files between eight machines through GitHub, for the big run (../swarm/hub.py is the two-helper test's). Every machine has one branch that always holds ONE commit without a parent. BRANCHES: all machines, commas, the leader first.
send FILE: this machine's change of a round (replaces the last one). collect NAME ROUND PARTS NEED LATE: the leader waits for all PARTS, but only LATE seconds more once NEED are there. pub FILE ROUND: the leader's new common network.
pull NAME ROUND OUT: the others wait for the common network of ROUND or a later one; prints which. A late machine so goes on with everybody else's.
restore: a machine with an empty folder takes back what its branch holds of this run, before it pushes anything. Everything stands under RUN/ (the environment's RUN, a name for one attempt), so nothing of an earlier attempt is mistaken for this one's.
put FILE...: results that stay. gather NAME PARTS NEED LATE: results NAME.<number>.txt of all machines into W/got. get BRANCH NAME OUT: waits for one result. status TEXT: one line with the time."""
import sys, os, re, subprocess, time, glob, shutil, fcntl
W, REPO, MY, BR, cmd, *a = sys.argv[1:]; RUN = os.environ['RUN']; K = W + '/keep'; X = W + '/x'; os.makedirs(K, exist_ok=True); IX = W + '/hub.index'; TRAIL = '\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_012Cc21XYDz7tqqmuCY71YFC'
def git(*c, **k): return subprocess.run(['git', '-C', REPO, *c], capture_output=True, check=True, timeout=300, env={**os.environ, 'GIT_INDEX_FILE': IX}, **k).stdout
def push(msg):
    lk = open(W + '/hub.lock', 'w'); fcntl.flock(lk, fcntl.LOCK_EX)      # the half-hourly status line and the trainer must not push at once
    if os.path.exists(IX): os.remove(IX)
    for f in sorted(glob.glob(K + '/**', recursive=True)):
        if os.path.isfile(f): h = git('hash-object', '-w', f).decode().strip(); git('update-index', '--add', '--cacheinfo', f'100644,{h},{RUN}/{os.path.relpath(f, K)}')
    c = git('commit-tree', git('write-tree').decode().strip(), '-m', msg + TRAIL).decode().strip()
    for i in range(180):      # three hours: a short trouble at GitHub must not end a run
        try: git('push', '-q', '-f', 'origin', f'{c}:refs/heads/{MY}'); return
        except (subprocess.CalledProcessError, subprocess.TimeoutExpired) as e: err = (e.stderr or b'').decode()[-300:]; print('push failed', err, file=sys.stderr, flush=True); time.sleep(min(60, 5 * 2 ** i))
    sys.exit(1)
def fetch(b):
    for i in range(4):
        try: git('fetch', '-q', 'origin', f'+refs/heads/{b}:refs/hub/{b}'); return git('ls-tree', '-r', '--name-only', f'refs/hub/{b}').decode().split('\n')
        except (subprocess.CalledProcessError, subprocess.TimeoutExpired) as e: err = (e.stderr or b'').decode()[-300:]
        if "couldn't find remote ref" in err: return []
        time.sleep(3 * 2 ** i)
    print('fetch failed', b, err, file=sys.stderr, flush=True)
    return []
def all_of(pat, parts, need, late):
    t0, have = None, {}
    while True:
        for b in BR.split(','):
            for f in fetch(b):
                k = os.path.basename(f); m = re.fullmatch(pat, k)
                if m and f.startswith(RUN + '/') and k not in have: have[k] = git('show', f'refs/hub/{b}:{f}')
        if len(have) >= parts: return have
        if len(have) >= need:
            t0 = t0 or time.time()
            if time.time() - t0 > late: print('going on without', parts - len(have), 'late machines', flush=True); return have
        time.sleep(8)
def write(o, v): open(o + '.in', 'wb').write(v); os.replace(o + '.in', o)
if cmd == 'send': D = K + '/x'; shutil.rmtree(D, ignore_errors=True); os.makedirs(D); shutil.copy(a[0], D); push('Self-play helper: weights')
elif cmd == 'collect':
    n, r = a[:2]; os.makedirs(X, exist_ok=True)
    for k, v in all_of(re.escape(f'{n}.{r}.') + r'\d+\.npy', *map(int, a[2:])).items(): write(f'{X}/{k}', v)
elif cmd == 'pub': D = K + '/state'; shutil.rmtree(D, ignore_errors=True); os.makedirs(D); shutil.copy(a[0], D); open(f'{D}/at', 'w').write(f'{os.path.basename(a[0])} {a[1]}'); push('Self-play helper: common network')
elif cmd == 'pull':
    n, r, o = a[0], int(a[1]), a[2]; L = BR.split(',')[0]
    while True:
        if f'{RUN}/state/at' in fetch(L):
            f, at = git('show', f'refs/hub/{L}:{RUN}/state/at').decode().split()
            if f == n + '.state.npz' and int(at) >= r: write(o, git('show', f'refs/hub/{L}:{RUN}/state/{f}')); print(at); break
        if f'{RUN}/{n}.state.npz' in fetch(L): write(o, git('show', f'refs/hub/{L}:{RUN}/{n}.state.npz')); print('last'); break      # training of this network is over: the leader keeps its last state
        time.sleep(8)
elif cmd == 'put':
    for f in a: shutil.copy(f, K)
    push('Self-play helper: results')
elif cmd == 'restore':
    fs = [f for f in fetch(MY) if f.startswith(RUN + '/')] if not os.path.exists(K + '/status.txt') else []
    for f in fs: o = f'{K}/{f[len(RUN) + 1:]}'; os.makedirs(os.path.dirname(o), exist_ok=True); write(o, git('show', f'refs/hub/{MY}:{f}'))
    print(len(fs), 'files taken back from the branch')
elif cmd == 'gather':
    os.makedirs(W + '/got', exist_ok=True)
    for k, v in all_of(re.escape(a[0]) + r'\.\d+\.txt', *map(int, a[1:])).items(): write(f'{W}/got/{k}', v)
elif cmd == 'status': open(K + '/status.txt', 'a').write(time.strftime('%m-%d %H:%M ', time.gmtime()) + ' '.join(a) + '\n'); push('Self-play helper: status')
elif cmd == 'get':
    b, n, o = a
    while f'{RUN}/{n}' not in fetch(b): time.sleep(20)
    write(o, git('show', f'refs/hub/{b}:{RUN}/{n}'))
