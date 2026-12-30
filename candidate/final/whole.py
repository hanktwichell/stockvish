"""whole.py W: is every opponent of play.sh whole? Starts, for each of the eight matches, the release's own match program (versus/results/X/run.sh of origin/main 4f2a78ff5) for a minute and then our play.sh with two pairs of development teams and compares the
opponent's live programs as the system sees them: the program file (hash), its arguments, its working folder, and every variable of its environment that starts with SAL_, MG_, TYR_ or a name the engines read. Also that each checkout is the frozen commit without a change.
No candidate meets anybody in the release's own matches; no score is printed or kept anywhere. Allowed to differ: what slowed an engine to the ladder's machine (SAL_NOTILES, MG_NOTILES, pn=35 and with it Salamence's pvgrid=1), folders' names, and the harness's own switches (LOGS, ENGINE_DEBUG)."""
import sys, os, re, glob, subprocess, hashlib, time, json, shutil
W = os.path.abspath(sys.argv[1]); H = os.path.dirname(os.path.abspath(__file__)); V = W + '/vs'; T = W + '/whole'; MAIN = '4f2a78ff51dd751952f5756660249712ab318d86'
shutil.rmtree(T, ignore_errors=True); os.makedirs(T + '/w'); os.makedirs(T + '/versus/results'); os.makedirs(T + '/versus/ladder')
show = lambda p: subprocess.run(['git', '-C', H, 'show', f'{MAIN}:{p}'], capture_output=True, check=True).stdout
for x in os.listdir(V): os.symlink(f'{V}/{x}', f'{T}/w/{x}') if x != 'metagross.sh' else None
os.path.exists(T + '/w/s16') or os.symlink(V + '/v16', T + '/w/s16'); open(T + '/versus/ladder/match.js', 'wb').write(show('versus/ladder/match.js')); open(T + '/versus/results/teams.txt', 'wb').write(show('versus/results/teams.txt'))
JOBS = {'sal-open': ('salamence29', 'v16'), 'sal-closed': ('salamence31', 'v16'), 'dra-open': ('salamence29', 'd1141'), 'dra-closed': ('salamence31', 'd115'), 'tyr-open': ('tyranitar30', 't113'), 'tyr-closed': ('tyranitar31', 't113'), 'met-open': ('metagross9', 'm03'), 'met-closed': ('metagross12', 'm03')}
ALSO = {'d1141': 's16d', 'd115': 's16e'}      # the program behind Dragonite's preview or moves
LAZY = {'d1141': {'d1141'}}      # v1.14.1's own program starts only when its preview book has a page for the opponent's six (engine_player.js:520); its path and settings are compared by same.py
def clean(s, d):
    for a in (T + '/w/s16/', T + '/w/', V + '/'): s = s.replace(a, 'V/v16/' if a.endswith('s16/') else 'V/')
    s = re.sub(r'(:pvgrid=1)?:pn=35|(,pvgrid=1)?,pn=35', '', s); return re.sub(r'[,:]pvgrid=1', '', s)
def live(root, dirs):
    """programs under process `root` whose file lies in one of `dirs`"""
    kids = {}; 
    for p in glob.glob('/proc/[0-9]*/stat'):
        try: s = open(p).read(); a = s.rsplit(')', 1)[1].split(); kids.setdefault(int(a[1]), []).append(int(s.split(' ', 1)[0]))
        except (OSError, IndexError): pass
    todo, out = [root], set()
    while todo:
        q = todo.pop(); todo += kids.get(q, [])
        try:
            e = os.path.realpath(f'/proc/{q}/exe'); d = next((x for x in dirs if e.startswith(f'{V}/{x}/')), None)
            if not d: continue
            c = [clean(x, d) for x in open(f'/proc/{q}/cmdline').read().split('\0')[1:] if x]; v = sorted(clean(x, d) for x in open(f'/proc/{q}/environ').read().split('\0') if re.match(r'(SAL|MG|TYR|HL|DRAG|VGC|BOOK|NET|ENGINE_(?!DEBUG|STDERR))\w*=', x) and not x.startswith(('SAL_NOTILES=', 'MG_NOTILES=')))
            v = [x for x in v if not re.match(r'SAL_(SET|NET)=', x) or x.split('=')[0].encode() in open(e, 'rb').read()]      # the releases' scripts set SAL_SET for Salamence, and the other side's program inherits it; one whose file doesn't even hold the name can't read it
            if d[0] in 'vs' and not any(x.startswith('SAL_NET=') for x in v):      # Salamence without SAL_NET takes the network whose path is built into the program (src/main.rs:180)
                n = re.search(rb'/[\w./-]*?/salamence/nets/v15-battle\.bin', open(e, 'rb').read()); v = sorted(v + ['SAL_NET=' + clean(os.path.realpath(n.group().decode()), d)]) if n else v
            out.add((d, hashlib.sha256(open(e, 'rb').read()).hexdigest()[:8], tuple(c), tuple(v), clean(os.path.realpath(f'/proc/{q}/cwd'), d) if os.path.realpath(f'/proc/{q}/cwd').startswith(V) else '-'))
        except OSError: pass
    return out
def watch(cmd, env, dirs, secs, cwd):
    p = subprocess.Popen(cmd, env=env, cwd=cwd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True); seen = set(); t = time.time()
    while p.poll() is None and time.time() - t < secs: seen |= live(p.pid, dirs); time.sleep(.3)
    if p.poll() is None: os.killpg(p.pid, 15); p.wait()
    return seen
bad = 0; only = sys.argv[2:]
for job, (match, d) in JOBS.items():
    if only and job not in only: continue
    dirs = [d] + ([ALSO[d]] if d in ALSO else []); R = f'{T}/versus/results/{match}'; os.makedirs(R, exist_ok=True); open(R + '/run.sh', 'wb').write(show(f'versus/results/{match}/run.sh')); env = {k: v for k, v in os.environ.items() if not re.match(r'(SAL|MG|TYR|A|B|OUT|TEAMS)(_|$)', k)}
    one = watch(['bash', R + '/run.sh', T + '/w'], {**env, 'OUT': f'{T}/out.{job}', 'PARTS': '0'}, dirs, 60, R); shutil.rmtree(f'{T}/out.{job}', ignore_errors=True)
    two = watch(['bash', H + '/play.sh', W, 'none', job, '9', '9'], {**env, 'PAIRS': '2', 'HUBREPO': os.environ.get('HUBREPO', H)}, dirs, 60, H); shutil.rmtree(f'{W}/final1.trial/{job}/9', ignore_errors=True)
    git = [subprocess.run(['git', '-C', f'{V}/{d}', *c], capture_output=True, text=True).stdout.strip() for c in (['rev-parse', 'HEAD'], ['status', '--short', '--untracked-files=no'])]
    ok = bool(one) and one == two and not git[1] and {x[0] for x in one} | LAZY.get(d, set()) == set(dirs); bad += not ok; print(f'{job}: {"the same programs, arguments and settings" if ok else "DIFFERENT"}; {d} {git[0][:9]}{" CHANGED" if git[1] else ""}; ' + '; '.join(f'{x[0]} {x[1]}' for x in sorted(one)))
    if not ok: [print('   release only' if x in one else '   ours only', x) for x in sorted(one ^ two)]
print('ALL WHOLE' if not bad else f'{bad} NOT SHOWN TO BE WHOLE')
