#!/usr/bin/env python3
"""Every team with every play style against the 50 teams we meet most on the ladder, in the Engine's simulator.

    cd engine && cargo build --release --bin teameval
    python3 scripts/team-styles/run.py BLOCK [--styles greedy,cautious] [--opp cautious] [--threads 3] [--out DIR] [--bin engine/target/release/teameval]

A block gives each team and style about 200 games: each opponent team as often as we really meet it
(teambuilder/meta/ladder-field/weights.json). All styles and teams of a block meet the same opponents with the same
seeds, on both sides in turn, so they can be compared game by game. Blocks differ only in their seeds: play as many as
you like, on as many machines as you like, and give all the files to table.py. Stopped, it goes on where it was.

The player is Dragonite v1.7's search and networks at 60 ms a move (without its memory and its reply network). The
other side plays the same search, greedy unless --opp names another style (then the file is block-BLOCK-STYLE.tsv).
Both see full teams, which the ladder's players don't.
"""
import argparse, concurrent.futures as cf, glob, json, os, random, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); FIELD = ROOT + '/teambuilder/meta/ladder-field'
BASE = 'te=5:rc=6:mr=4/0.5/1:ad:p=144'
# as on the ladder: greedy always takes its first choice at team preview too, minimax expects perfect replies
STYLES = {s: f'search:60:hp={0 if s == "minimax" else 0.9}:{BASE}{":max" if s == "greedy" else ""}:st={s}' for s in ('greedy', 'lookahead', 'minimax', 'aggressive', 'cautious', 'erratic')}

def main():
    p = argparse.ArgumentParser()
    p.add_argument('block', type=int); p.add_argument('--threads', type=int, default=os.cpu_count() or 4); p.add_argument('--games', type=int, default=200)
    p.add_argument('--out', default=HERE + '/results'); p.add_argument('--bin', default=ROOT + '/engine/target/release/teameval'); p.add_argument('--limit', type=int, default=0, help='stop after this many jobs')
    p.add_argument('--styles', default=','.join(STYLES), help='ours, separated by commas'); p.add_argument('--opp', default='greedy', choices=list(STYLES))
    a = p.parse_args()
    os.makedirs(a.out, exist_ok=True); against = '' if a.opp == 'greedy' else '-' + a.opp; out = f'{a.out}/block-{a.block}{against}.tsv'; ours = a.styles.split(',')
    w = json.load(open(FIELD + '/weights.json'))['weights']; tot = sum(w.values()); lists = sorted(w)
    n = {l: 2 * max(1, round(a.games * w[l] / tot / 2)) for l in lists}
    done = {tuple(x.split('\t')[:2]) for x in open(out)} if os.path.exists(out) else set()
    jobs = [(s, l) for l in random.Random(a.block).sample(lists, len(lists)) for s in ours if (s, l) not in done]
    if a.limit: jobs = jobs[:a.limit]
    tmp = tempfile.mkdtemp(prefix='team-styles-'); data = ROOT + '/engine/data/candidates'
    for l in lists:
        t = '\n'.join(x for x in open(f'{FIELD}/{l}.txt').read().split('\n') if not x.startswith('#')).strip()
        open(f'{tmp}/{l}.txt', 'w').write(f'=== [gen9championsvgc2026regmd] {l} ===\n\n{t}\n')
    env = {**os.environ, 'VGC_EVAL_WEIGHTS': data + '/vnet_v16.json', 'VGC_HUMAN': data + '/human_policy_v16.json', 'VGC_RACE_HUMAN2': data + '/human_policy_v14.json'}
    def job(j):
        s, l = j; f = f'{tmp}/{s}-{l}.out'
        r = subprocess.run([a.bin, HERE + '/teams.txt', f'{tmp}/{l}.txt', f'games={n[l]}', 'threads=1', f'player={STYLES[s]}', f'opp={STYLES[a.opp].replace(":st=greedy", "")}', f'seed={a.block * 1000 + lists.index(l)}', f'out={f}'], cwd=ROOT + '/engine', env=env, capture_output=True, text=True)
        if r.returncode: raise RuntimeError(f'{s} {l}: {r.stderr[-500:]}')
        c = {}
        for x in sorted(open(f), key=lambda x: (x.split('\t')[0], int(x.split('\t')[1]))):
            t, _, _, v = x.rstrip('\n').split('\t'); c.setdefault(t, []).append({'1': 'W', '0': 'L'}.get(v, 'T'))
        return ''.join(f'{s}\t{l}\t{t}\t{"".join(v)}\n' for t, v in c.items())
    with cf.ThreadPoolExecutor(a.threads) as ex, open(out, 'a') as o:
        for k, r in enumerate(cf.as_completed([ex.submit(job, j) for j in jobs]), 1):
            o.write(r.result()); o.flush()
            if k % 10 == 0 or k == len(jobs): print(f'block {a.block}{against}: {k} of {len(jobs)}', flush=True)

if __name__ == '__main__': main()
