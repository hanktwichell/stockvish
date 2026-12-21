#!/usr/bin/env python3
"""Where our ladder games are won and lost, turn by turn, by the value network.

    python3 -I tools/turn_gain.py RECORDS.jsonl SIDES.txt GAMES_DIR [--weights W] [--by version|style|team] [--only VERSION]

RECORDS: `tools/logs/ingest.js` records of filled ladder games (`fill_closed.js`); SIDES: "BATTLE_ID SIDE" lines,
our side; GAMES_DIR: `ladder/games` (each game's version, player spec and team).

Each turn's start is valued for our side by the network (`logfeat --vnet`, `vcheck`), and the result ends the
game (1 or 0). A turn's gain is the next turn's value minus its own: luck (crits, misses, speed ties) and both
players' choices. The network is trained on human games, so against a typical player of its data the gains average
zero; a positive mean says we chose better than our opponents did on that turn (luck averages out over games).
"Turn 1 value" is where preview and leads left us; "play" is the result minus that.
"""
import argparse, collections, glob, json, os, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('records'); ap.add_argument('sides'); ap.add_argument('games')
    ap.add_argument('--weights', default=os.path.join(ROOT, 'data/candidates/vnet_v13.json'))
    ap.add_argument('--by', default='version', choices=['version', 'style', 'team'])
    ap.add_argument('--only', help='only games of this version (e.g. 1.2)')
    ap.add_argument('--worst', type=int, default=0, help='also list the N turns that lost us the most value')
    a = ap.parse_args()
    meta = {}
    for f in glob.glob(os.path.join(a.games, '*.json')):
        d = json.load(open(f))
        p = (d.get('engine') or {}).get('player') or ''
        style = p.split('style=')[1].split(':')[0] if 'style=' in p else (d.get('arm') or '')
        meta[d['room']] = {'version': str(d.get('version')), 'style': f"{d.get('version')}/{style}",
                           'team': (d.get('us') or {}).get('team') or ''}
    ours = {}
    for l in open(a.sides):
        g, s = l.split()
        ours[g] = int(s)
    tmp = tempfile.mkdtemp(prefix='turn_gain')
    rec, keys = os.path.join(tmp, 'r.jsonl'), []
    with open(rec, 'w') as out:
        for l in open(a.records):
            d = json.loads(l)
            if d['g'] not in ours or d['g'] not in meta or (a.only and meta[d['g']]['version'] != a.only):
                continue
            st = d['state']
            # logfeat skips these; keep the rows aligned
            if st.get('ended') or any(not any(p.get('active') is not None and not p.get('fainted') for p in s['pokemon'])
                                      for s in st['sides']):
                continue
            out.write(l)
            keys.append((d['g'], d['turn'], d['winner']))
    rel = os.path.join(ROOT, 'target/release')
    binf = os.path.join(tmp, 'r.bin')
    subprocess.run([os.path.join(rel, 'logfeat'), rec, binf, '--vnet'], check=True, capture_output=True)
    vals = subprocess.run([os.path.join(rel, 'vcheck'), a.weights, binf, str(len(keys))], check=True,
                          capture_output=True, text=True).stdout.split()
    if len(vals) != len(keys):
        sys.exit(f'{len(vals)} values for {len(keys)} positions')
    games = collections.defaultdict(list)
    for (g, t, w), v in zip(keys, vals):
        s = ours[g]
        x = float(v) if s == 0 else 1 - float(v)
        games[g].append((t, x, w == s))
    agg = collections.defaultdict(lambda: collections.defaultdict(list))
    first = collections.defaultdict(list)
    for g, l in games.items():
        l.sort()
        k0 = meta[g][a.by]
        first[k0].append((l[0][1], l[-1][2]))
        for i, (t, x, won) in enumerate(l):
            nxt = l[i + 1][1] if i + 1 < len(l) else (1.0 if won else 0.0)
            k = 'last' if i + 1 == len(l) else (str(t) if t <= 4 else '5+')
            agg[k0][k].append(nxt - x)
    if a.worst:
        drops = []
        for g, l in games.items():
            for i, (t, x, won) in enumerate(l):
                nxt = l[i + 1][1] if i + 1 < len(l) else (1.0 if won else 0.0)
                drops.append((nxt - x, g, t, x, nxt, meta[g]['style'], meta[g]['team']))
        drops.sort()
        print('| game | turn | before | after | change | style | team |')
        print('|---|---|---|---|---|---|---|')
        for dv, g, t, x, nxt, st, tm in drops[:a.worst]:
            print(f'| {g} | {t} | {x:.3f} | {nxt:.3f} | {dv:+.3f} | {st} | {tm} |')
        print()
    cols = ['1', '2', '3', '4', '5+', 'last']
    print(f"| {a.by} | games | turn 1 value | won | play | " + ' | '.join(f'turn {c}' for c in cols) + ' |')
    print('|---' * (5 + len(cols)) + '|')
    for k in sorted(first):
        f = first[k]
        n = len(f)
        v1 = sum(x for x, _ in f) / n
        wr = sum(w for _, w in f) / n
        cells = []
        for c in cols:
            d = agg[k].get(c, [])
            if not d:
                cells.append('')
                continue
            m = sum(d) / len(d)
            se = (sum((x - m) ** 2 for x in d) / max(1, len(d) - 1)) ** 0.5 / len(d) ** 0.5
            cells.append(f'{m:+.3f} ±{1.96 * se:.3f}')
        print(f'| {k} | {n} | {v1:.3f} | {wr:.3f} | {wr - v1:+.3f} | ' + ' | '.join(cells) + ' |')


if __name__ == '__main__':
    main()
