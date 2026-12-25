#!/usr/bin/env python3
"""Continuous training on the farms' newest games: live.py [--share DIR] [--data DIR].

Runs for ever, in cycles. A cycle: unpack the farms' newest game files (SHARE/data/*/*.rec.gz) into DATA/pool until the newest POOL
are there, and drop older ones; train STEPS steps from the last network at a constant rate; save DATA/nK.pt and .bin; publish the
.bin to SHARE/nets and name it in SHARE/nets/latest, which the farms read; play it against the one before (and, every REF cycles,
against fixed opponents) and append everything to runs/live.log. Settings are read again every cycle from SHARE/live.json (then DATA/live.json), so they
can be changed while it runs: {"steps":1500,"pool":120,"lr":0.001,"lam":0.6,"batch":1024,"ref":4,"min_new":8}.
Stopped and started again it carries on from the highest nK it finds (the optimiser's state is in DATA/live.opt)."""
import argparse, glob, gzip, json, os, re, shutil, subprocess, sys, time
import numpy as np, torch
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here)
sys.path.insert(0, here)
from model import Net, REC, batch, losses, tables

ap = argparse.ArgumentParser()
ap.add_argument('--share', default='/mnt/project-files/metagross'); ap.add_argument('--data', default=os.path.join(root, 'data'))
ap.add_argument('--layers', type=int, default=3); ap.add_argument('--d', type=int, default=64)
ap.add_argument('--tag', default='', help='a second trainer beside the main one: nets, state and log get this suffix, and the farms do not see its networks')
ap.add_argument('--cycles', type=int, default=0, help='stop after this many cycles (0: never); with 1, one bounded command makes one network')
ap.add_argument('--arena', default='target/release/arena'); ap.add_argument('--panel', default='panel/target/release/panel')
a = ap.parse_args()
T = '-' + a.tag if a.tag else ''; NETS = 'nets' + T; STATE = 'state' + T; N = 'n' if not a.tag else a.tag
pool = os.path.join(a.data, 'pool'); os.makedirs(pool, exist_ok=True); os.makedirs(os.path.join(root, 'runs'), exist_ok=True); os.makedirs(os.path.join(a.share, NETS), exist_ok=True)
log = open(os.path.join(root, 'runs', f'live{T}.log'), 'a')
def say(s):
    log.write(time.strftime('%H:%M ', time.gmtime()) + s + '\n'); log.flush()
    try:
        with open(os.path.join(a.share, f'live{T}.log'), 'a') as f: f.write(time.strftime('%H:%M ', time.gmtime()) + s + '\n')
    except Exception: pass
def cfg():
    c = {'steps': 1500, 'pool': 120, 'lr': 1e-3, 'lam': 0.6, 'batch': 1024, 'ref': 4, 'min_new': 8}
    for d in (a.share, a.data):
        try: c.update(json.load(open(os.path.join(d, 'live.json'))))
        except Exception: pass
    return c
def sync(n):
    """The newest n farm files, unpacked; returns their local paths, newest first."""
    src = sorted(glob.glob(os.path.join(a.share, 'data', '*', '*.rec.gz')), key=os.path.getmtime, reverse=True)[:n]
    want = {}
    for f in src:
        o = os.path.join(pool, os.path.basename(os.path.dirname(f)) + '-' + os.path.basename(f)[:-3])
        want[o] = f
    for o in glob.glob(os.path.join(pool, '*')):
        if o not in want: os.remove(o)
    out = []
    for o, f in want.items():
        if not os.path.exists(o):
            try:
                with gzip.open(f, 'rb') as i, open(o + '.tmp', 'wb') as w: shutil.copyfileobj(i, w, 1 << 22)
                if os.path.getsize(o + '.tmp') % REC.itemsize: raise ValueError('not whole records')
                os.rename(o + '.tmp', o)
            except Exception as e:
                say(f'bad file {f}: {e}')
                if os.path.exists(o + '.tmp'): os.remove(o + '.tmp')
                continue
        out.append(o)
    return out
def arena(x, y, pairs, seed, prog):
    try:
        r = subprocess.run([os.path.join(root, prog), x, y, str(pairs), '4', str(seed), os.path.join(root, 'teams/dev.txt'), 'same'], capture_output=True, text=True, cwd=root, timeout=1800)
        return (r.stdout.strip().splitlines() or ['no result: ' + r.stderr[-200:]])[-1]
    except Exception as e: return f'arena failed: {e}'

torch.manual_seed(1); rng = np.random.default_rng(int(time.time())); torch.set_num_threads(4)
net = Net(tables(os.path.join(here, 'tables.bin')), d=a.d, heads=a.d // 16, ff=2 * a.d, layers=a.layers)
st = os.path.join(a.share, STATE)
for f in glob.glob(os.path.join(st, N + '*.pt')) + glob.glob(os.path.join(st, f'live{T}.opt')):   # a fresh machine takes the shared state
    if not os.path.exists(os.path.join(a.data, os.path.basename(f))): shutil.copy(f, a.data)
have = sorted(int(m.group(1)) for f in glob.glob(os.path.join(a.data, N + '*.pt')) if (m := re.fullmatch(N + r'(\d+)\.pt', os.path.basename(f))))
k = have[-1] if have else 0
if have: net.load_state_dict(torch.load(os.path.join(a.data, f'{N}{k}.pt')))
else: torch.save(net.state_dict(), os.path.join(a.data, f'{N}0.pt')); net.save(os.path.join(a.data, f'{N}0.bin'))
opt = torch.optim.AdamW(net.parameters(), lr=1e-3, weight_decay=1e-4)
if os.path.exists(os.path.join(a.data, f'live{T}.opt')):
    try: opt.load_state_dict(torch.load(os.path.join(a.data, f'live{T}.opt')))
    except Exception as e: say(f'optimiser state not loaded: {e}')
avg = Net(tables(os.path.join(here, 'tables.bin')), d=a.d, heads=a.d // 16, ff=2 * a.d, layers=a.layers); avg.load_state_dict(net.state_dict())
for f in glob.glob(os.path.join(st, f'live{T}.avg')):
    if not os.path.exists(os.path.join(a.data, os.path.basename(f))): shutil.copy(f, a.data)
if os.path.exists(os.path.join(a.data, f'live{T}.avg')):
    try: avg.load_state_dict(torch.load(os.path.join(a.data, f'live{T}.avg')))
    except Exception as e: say(f'average not loaded: {e}')
say(f'live training starts from n{k}')
for j in (k, k - 1, 0):   # opponents of the first arenas
    f = os.path.join(a.data, f'{N}{j}.bin')
    if j >= 0 and not os.path.exists(f) and os.path.exists(os.path.join(a.share, NETS, f'{N}{j}.bin')): shutil.copy(os.path.join(a.share, NETS, f'{N}{j}.bin'), f)
seen = set(); done = 0
while not a.cycles or done < a.cycles:
    done += 1
    c = cfg()
    while True:
        files = sync(c['pool'])
        if len([f for f in files if f not in seen]) >= c['min_new'] or not seen and files: break
        time.sleep(30)
    new = len([f for f in files if f not in seen]); seen = set(files)
    maps = [np.memmap(f, dtype=REC, mode='r') for f in files]
    maps = [m for m in maps if len(m)]
    sizes = np.array([len(m) for m in maps], dtype=np.float64)
    for g in opt.param_groups: g['lr'] = c['lr']
    t0 = time.time(); run = np.zeros(3); net.train()
    for step in range(c['steps']):
        cnt = rng.multinomial(c['batch'], sizes / sizes.sum())
        b = batch(np.concatenate([m[np.sort(rng.integers(0, len(m), n))] for m, n in zip(maps, cnt) if n]))
        lv, la, lp, _ = losses(net, b, c['lam'])
        loss = lv.mean() + 0.5 * la.mean() + lp
        opt.zero_grad(); loss.backward(); torch.nn.utils.clip_grad_norm_(net.parameters(), 1.0); opt.step()
        run += [lv.mean().item(), la.mean().item(), lp.item()]
        if c.get('ema', 0) > 0:
            with torch.no_grad():
                for p, q in zip(avg.parameters(), net.parameters()): p.mul_(c['ema']).add_(q, alpha=1 - c['ema'])
    run /= c['steps']; k += 1
    ema = c.get('ema', 0) > 0
    if not ema: avg.load_state_dict(net.state_dict())
    # with "ema" in live.json the published network is the running average of the weights (steadier than the last step's); the .pt stays the trained one
    torch.save(net.state_dict(), os.path.join(a.data, f'{N}{k}.pt')); avg.save(os.path.join(a.data, f'{N}{k}.bin')); torch.save(avg.state_dict(), os.path.join(a.data, f'live{T}.avg'))
    if ema: net.save(os.path.join(a.data, f'{N}{k}r.bin'))
    torch.save(opt.state_dict(), os.path.join(a.data, f'live{T}.opt'))
    shutil.copy(os.path.join(a.data, f'{N}{k}.bin'), os.path.join(a.share, NETS, f'.{N}{k}.tmp')); os.replace(os.path.join(a.share, NETS, f'.{N}{k}.tmp'), os.path.join(a.share, NETS, f'{N}{k}.bin'))
    with open(os.path.join(a.share, NETS, 'latest'), 'w') as f: f.write(f'{N}{k}\n')
    # the trainer's whole state, so that another machine can carry on: the newest .pt and the optimiser
    st = os.path.join(a.share, STATE); os.makedirs(st, exist_ok=True)
    for f in glob.glob(os.path.join(st, N + '*.pt')): os.remove(f)
    shutil.copy(os.path.join(a.data, f'{N}{k}.pt'), st); shutil.copy(os.path.join(a.data, f'live{T}.opt'), st); shutil.copy(os.path.join(a.data, f'live{T}.avg'), st)
    made = sorted({re.match(r'.*-(n\d+)-', os.path.basename(f)).group(1) for f in files}, key=lambda s: int(s[1:]))
    say(f'{N}{k}: {c["steps"]} steps in {time.time() - t0:.0f} s on {len(maps)} files ({int(sizes.sum())} positions, {new} files new, from {made[0]}..{made[-1]}), lr {c["lr"]}: value {run[0]:.4f} guesses {run[1]:.4f} choices {run[2]:.4f}')
    del maps
    S = 'steps=16:floor=0'
    say('  ' + arena(f'mg:data/{N}{k}.bin:{S}', f'mg:data/{N}{k - 1}.bin:{S}', 100, k, a.arena))
    if ema: say('  average against last step: ' + arena(f'mg:data/{N}{k}.bin:{S}', f'mg:data/{N}{k}r.bin:{S}', 100, k + 7, a.arena))
    if k % c['ref'] == 0:
        if not a.tag: say('  ' + arena(f'mg:data/{N}{k}.bin:{S}', f'mg:data/{N}0.bin:{S}', 100, k, a.arena))
        say('  ' + arena(f'mg:data/{N}{k}.bin:ms=150:floor=0', 'sal:../salamence/nets/salamence.bin:ms=150', 60, k, a.panel))
