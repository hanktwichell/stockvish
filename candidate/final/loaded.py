"""loaded.py W files|build [NAME...]: what whole.py can't see, because its two sides start the same files in W/vs. The yardstick here is the release's own commit, fetched from the repository, never a file of ours.
files: plays two pairs of development teams of each of the eight matches of play.sh (seed "trial-...", unit 8) under strace and takes every file that the opponent's programs and the harness open. A file of the opponent's folder must be byte for byte the one in the release's commit;
       for networks and books it also says where the project itself wrote down the hash, if it did. No score is printed.
build: makes each opponent's source tree anew from its commit (and the patches its own match script names), lays it over the folder in a private mount, builds it with the commands of versus/setup.sh of origin/main 4f2a78ff5, the script behind the releases' published matches, and compares the program file with the one we play."""
import sys, os, re, subprocess, hashlib, collections, shutil
W = os.path.abspath(sys.argv[1]); MODE = sys.argv[2]; ONLY = sys.argv[3:]; H = os.path.dirname(os.path.abspath(__file__)); R = os.environ.get('HUBREPO') or subprocess.run(['git', '-C', H, 'rev-parse', '--show-toplevel'], capture_output=True, text=True).stdout.strip()
V = W + '/vs'; MAIN = '4f2a78ff51dd751952f5756660249712ab318d86'; S16, D1141, D115, T113, M03 = '8b0896f8ad117529aa256e08ba48906280168b40', '669ed34fa3804d9d5fa88f9a904460c2aae04f43', '30ceec1c2c858c2c729b51198ab9971f480eed33', 'b259b8a74de990c1cee66cba4e1f930a700ec943', '54f7c92e6008b5ffd49fcd51b87d5fe952a31c3c'
P = 'engine/patches/salamence_v16_'; OLDER = dict(d18='47d7aeb9d6e9f3bd6d0701ad46b700f07f3ea6a4', t18='dd98905115b9f663da342480fec3a6573dbe7c02', s13='c281c101944afd7d0ad973a315e079b50c87b5c4', s13h='c281c101944afd7d0ad973a315e079b50c87b5c4', m02='7c52c5f27a45ffd695d1154cf33d42232298de5c'); COMMIT = dict(v16=S16, d1141=D1141, s16d=S16, d115=D115, s16e=S16, t113=T113, m03=M03); PATCH = dict(s16d=[(D1141, P + 'look.patch')], s16e=[(D115, P + 'look.patch'), (D115, P + 'preview_time.patch')])
JOBS = {'sal-open': ['v16'], 'sal-closed': ['v16'], 'dra-open': ['d1141', 's16d'], 'dra-closed': ['d115', 's16e'], 'tyr-open': ['t113'], 'tyr-closed': ['t113'], 'met-open': ['m03'], 'met-closed': ['m03'],
        'ret.1': ['d18'], 'str.62': ['t18'], 'str.3': ['s13'], 'ret.4': ['m02'], 'hab.1': ['s13h'], 'ret.5': ['m02']}      # and the older engines of bar 3, played by meet.sh; m02 holds the human-like player too
git = lambda *a: subprocess.run(['git', '-C', R, *a], capture_output=True); sha = lambda b: hashlib.sha256(b).hexdigest(); bad = 0
if MODE == 'files':
    def noted(h, d):
        """where a project wrote this hash down: the release's own commit first, then the main branch"""
        for c, n in (({**COMMIT, **OLDER}.get(d, MAIN), 'release'), (MAIN, 'main')):
            for k in (12, 8):
                x = git('grep', '-l', h[:k], c, '--', '*.md', '*.sh', '*.json').stdout.decode().split()
                if x: return f'written down in {n}:{x[0].split(":", 1)[1]}'
        return 'no hash written down'
    seen = {}
    for job, ds in JOBS.items():
        if ONLY and job not in ONLY: continue
        old = '.' in job; j, u = job.split('.') if old else (job, '8'); log = f'{W}/loaded.{job}.strace'; keep = f'{W}/keep/f1.trial.{j}.{u}.txz'; os.path.exists(keep) and os.remove(keep); shutil.rmtree(f'{W}/final1.trial/{j}/{u}', ignore_errors=True)
        env = {**os.environ, 'PAIRS': '2', 'GAMES': '2', 'HUBREPO': R}; [env.pop(k, None) for k in ('FINAL_TEST', 'TEAMS')]
        out = subprocess.run(['strace', '-f', '-qq', '-s', '600', '-e', 'trace=openat,open,execve,chdir', '-o', log, 'bash', H + ('/meet.sh' if old else '/play.sh'), W, 'none', j, u, u], env=env, capture_output=True, text=True).stdout; done = 'ALL DONE' in out
        cwd, prog, files = {}, {}, collections.defaultdict(set)
        for l in open(log, errors='replace'):
            m = re.match(r'(\d+) +(\w+)\((.*)\) += (-?\d+)', l)
            if not m or m[4].startswith('-'): continue
            q, call, a = m[1], m[2], re.findall(r'"((?:[^"\\]|\\.)*)"', m[3]); 
            if not a: continue
            if call == 'execve': prog[q] = a[0]; continue
            if call == 'open' or call == 'openat':
                if a[0].startswith('/') and 'O_WRONLY' not in m[3] and 'O_RDWR' not in m[3] and 'O_DIRECTORY' not in m[3]: files[os.path.realpath(a[0])].add(prog.get(q, '?'))
        n = same = 0; nets = []; other = []; mods = 0
        for f in sorted(files):
            d = next((x for x in ds if f.startswith(f'{V}/{x}/')), None)
            if not d and not f.startswith(V + '/book/'): continue
            if not os.path.isfile(f): continue
            if f.endswith('/.git'): continue      # git's own pointer of a worktree
            if '/node_modules/' in f: mods += 1; continue
            b = open(f, 'rb').read(); h = sha(b); n += 1; p = os.path.relpath(f, f'{V}/{d}') if d else os.path.relpath(f, V); g = git('show', f'{(COMMIT | OLDER)[d]}:{p}') if d else None; ok = bool(g) and g.returncode == 0 and sha(g.stdout) == h; same += ok
            if not ok and not (not d and h.startswith('f96b90e9')): other.append(f'{d}/{p} {h[:8]}' + (' DIFFERENT FROM THE COMMIT' if g and g.returncode == 0 else ' not in the commit'))
            if p.endswith(('.bin', '.json', '.gz', '.txt')) and 'package' not in p: nets.append(f'      {(d or "") + "/" + p}: {h[:12]}, {"the commit has the same" if ok else "not from a commit"}; {noted(h, d)}')
        progs = [x for x in other if '/target/release/' in x]; rest = [x for x in other if x not in progs]; good = done and not rest and n > 0; bad += not good
        print(f'{job}: {"all from the release" if good else "NOT SHOWN"}; {n} files opened in {"/".join(ds)}, {same} byte for byte as in its commit; {mods} library files of node_modules (npm ci, by the lock file in the commit){"" if done else "; THE GAMES DID NOT END"}'); [print('      ' + x) for x in rest]; [print(x) for x in nets if x not in seen and not seen.setdefault(x, 1) is None]; sys.stdout.flush(); os.remove(log); shutil.rmtree(f'{W}/final1.trial/{j}/{u}', ignore_errors=True); os.path.exists(keep) and os.remove(keep)
else:
    BUILD = dict(s=("cargo build -q --release --manifest-path $D/salamence/Cargo.toml", '-C target-cpu=native', 'salamence/target/release/salamence-engine'), t=("cargo build -q --release --manifest-path $D/tyranitar/ladder/Cargo.toml", None, 'tyranitar/ladder/target/release/tyranitar-engine'), m=("cd $D/metagross && cargo build -q --release", '-C target-cpu=native -C target-feature=-prefer-256-bit', 'metagross/target/release/metagross-engine'), d=("cd $D/engine && cargo build -q --release", None, 'engine/target/release/engine')); BUILD['v'] = BUILD['s']
    text = git('show', f'{MAIN}:versus/setup.sh').stdout.decode(); assert all(x in text for x in ('cargo build -q --release --manifest-path "$W/$n/tyranitar/ladder/Cargo.toml"', 'RUSTFLAGS="-C target-cpu=native" cargo build -q --release --manifest-path "$W/$n/salamence/Cargo.toml"', 'RUSTFLAGS="-C target-cpu=native -C target-feature=-prefer-256-bit" cargo build -q --release)', '(cd "$W/$n/engine" && cargo build -q --release)')), 'versus/setup.sh builds otherwise'
    for d, c in COMMIT.items():
        if ONLY and d not in ONLY: continue
        F = f'{W}/fresh/{d}'; shutil.rmtree(F, ignore_errors=True); os.makedirs(F); a = subprocess.Popen(['git', '-C', R, 'archive', c], stdout=subprocess.PIPE); subprocess.run(['tar', 'x', '-C', F], stdin=a.stdout, check=True)
        for pc, pf in PATCH.get(d, []): subprocess.run(['patch', '-s', '-p1', '-d', F], input=git('show', f'{pc}:{pf}').stdout, check=True)
        cmd, flags, out = BUILD[d[0]]; env = {k: v for k, v in os.environ.items() if not k.startswith(('RUSTFLAGS', 'CARGO_TARGET', 'CARGO_BUILD', 'CARGO_PROFILE'))}; env['D'] = f'{V}/{d}'; flags and env.update(RUSTFLAGS=flags); conf = [x for x in (os.path.expanduser('~/.cargo/config.toml'), os.path.expanduser('~/.cargo/config')) if os.path.exists(x)]
        r = subprocess.run(['unshare', '-m', 'bash', '-c', f'mount --make-rprivate / && mount --bind {F} {V}/{d} && {cmd}'], env=env, capture_output=True, text=True); mine = sha(open(f'{V}/{d}/{out}', 'rb').read()); new = sha(open(f'{F}/{out}', 'rb').read()) if r.returncode == 0 else 'build failed: ' + r.stderr[-300:]
        ok = mine == new; bad += not ok; print(f'{d}: {"built anew from " + c[:9] + ", the same program" if ok else "DIFFERENT"}; ours {mine[:8]}, anew {new[:300] if r.returncode else new[:8]}; {cmd.replace("$D/", "")}; flags {flags or "none"}; {"cargo settings of this machine: " + ",".join(conf) if conf else "no cargo settings outside the tree"}'); sys.stdout.flush(); shutil.rmtree(F, ignore_errors=True)
print(('ALL FROM THE RELEASES' if MODE == 'files' else 'ALL PROGRAMS THE RELEASES\' OWN') if not bad else f'{bad} NOT SHOWN')
