#!/usr/bin/env python3
"""A preview book (`src/bin/previewbook.rs`) with the trained network's opinion mixed in.

  python3 -I book.py BOOK.jsonl TEAMS.txt SHEETS_DIR LOOKCHECK NET.bin OUT.jsonl [SHARE=0.4] [PRIOR=60]

The book's scores come from simulated games, in which nobody plays quite like the people and bots of the ladder; the network has seen real ones. Each tried plan's new score is
(1 - SHARE) of its games' (with PRIOR games at the page's average, as the best of many short tries is partly luck) and SHARE of the network's win chance over the leads and back
pairs this opponent usually brings (SHEETS_DIR/previews.json). Every plan then counts as tried equally often, since the doubt about short tries is in the score already."""
import importlib.util, json, os, re, subprocess, sys, tempfile

spec = importlib.util.spec_from_file_location('games', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'games.py')); G = importlib.util.module_from_spec(spec); spec.loader.exec_module(G)
book, teams, sheets, tool, net, out = sys.argv[1:7]; share, prior = (float(x) for x in (sys.argv[7:] + ['0.4', '60'][len(sys.argv) - 7:]))
pages = [json.loads(l) for l in open(book)]; seen = json.load(open(os.path.join(sheets, 'previews.json'))); rows, weight = [], {}
with tempfile.TemporaryDirectory() as d:
    with open(os.path.join(d, 'foes.txt'), 'w') as f:
        for name in sorted({p['foe'] for p in pages}): f.write(f'=== [gen9championsvgc2026regmd] {name} ===\n\n' + re.sub(r'(?m)^#.*\n', '', open(os.path.join(sheets, name + '.txt')).read()).strip() + '\n\n')
    for i, p in enumerate(pages):
        them = [G.ident(x) for x in p['them']]; s = seen[p['foe']]; often = [0.3 + next((v for q, v in s['seen'].items() if G.place([x], G.ident(q)) == 0), 0) for x in them]; leads = {}
        for k, n in s['leads'].items():
            l = [G.place(them, G.ident(x)) for x in k.split('+')]
            if len(l) == 2 and None not in l: leads[tuple(l)] = leads.get(tuple(l), 0) + n
        for a, b in G.pairs(range(6)):   # a lead not seen yet can still come
            if (a, b) not in leads and (b, a) not in leads: leads[a, b] = 0.05 * sum(s['leads'].values()) / 15
        z = sum(leads.values())
        for j, (plan, _, _) in enumerate(p['tried']):
            for k, ((a, b), n) in enumerate(leads.items()):
                back = [(x, y, often[x] * often[y]) for x, y in G.pairs([x for x in range(6) if x not in (a, b)])]; w = sum(x[2] for x in back); weight[f'{i}_{j}_{k}'] = n / z
                rows.append(f"{i}_{j}_{k}\t{p['team']}\t{p['foe']}\t{''.join(map(str, plan))}:1\t{a}{b}\t" + ','.join(f'{x}{y}:{v / w:.3f}' for x, y, v in back) + '\t0\t9\t-\t-\t0\n')
    open(os.path.join(d, 'games.tsv'), 'w').writelines(rows)
    subprocess.run([tool, os.path.join(d, 'games.tsv'), teams, os.path.join(d, 'foes.txt'), os.path.join(d, 'v.tsv'), 'net=' + net, 'race=0'], check=True)
    look = {}
    for l in open(os.path.join(d, 'v.tsv')): k, _, v = l.split('\t'); i, j, _ = map(int, k.split('_')); look[i, j] = look.get((i, j), 0) + weight[k] * float(v)
with open(out, 'w') as f:
    for i, p in enumerate(pages):
        old = p['plan']; games = sum(t[2] for t in p['tried']); mean = sum(t[1] * t[2] for t in p['tried']) / games
        p['tried'] = sorted(([t[0], (1 - share) * (t[1] * t[2] + prior * mean) / (t[2] + prior) + share * look[i, j], 240] for j, t in enumerate(p['tried'])), key=lambda t: -t[1])
        p['plan'], p['score'], p['games'] = p['tried'][0]; f.write(json.dumps(p) + '\n')
        print(f"{p['foe'][:34]:34} {old} -> {p['plan']} {p['score']:.3f}" + ('' if old == p['plan'] else '   (was %.3f)' % next(t[1] for t in p['tried'] if t[0] == old)))
