"""For hunt.sh. teams IN OUT: the team file once, then three more times the teams that seal, trap, lock or disguise. unit DIR SHEETS: writes DIR/faults.json (every game without its winner; the log of games with a fault) and prints one line without a score."""
import sys, re, json, glob, collections
ODD = re.compile(r'Gengarite|^- (Imprison|Disable|Infestation|Magma Storm|Taunt|Transform|Outrage|Thrash|Petal Dance|Last Resort)|Zoroark|Ditto|Tatsugiri|Pyukumuku', re.M | re.I)
if sys.argv[1] == 'teams':
    b = [x for x in re.split(r'(?m)^(?==== )', open(sys.argv[2]).read()) if x.strip()]; o = [x for x in b if ODD.search(x)]; assert len(b) == 100 and len(o) == 24, (len(b), len(o))
    open(sys.argv[3], 'w').write(''.join(x.rstrip('\n') + '\n\n' for x in b + o * 3)); print(len(b), 'teams,', len(o), 'of them three times more')
else:
    D, sheets = sys.argv[2:]; G = [json.loads(l) for f in sorted(glob.glob(f'{D}/games.*.jsonl')) for l in open(f)]; L = {}; n = collections.Counter()
    hard = lambda g: any(set(t) - {'trapped'} for t in g['trouble'].values()); some = lambda g: any(g['trouble'].values())
    for f in glob.glob(f'{D}/logs.*.jsonl'):
        for l in open(f):
            x = json.loads(l); L[x['pair'], x['g']] = x['log']
    S = collections.Counter((x['pair'], x['g']) for f in glob.glob(f'{D}/begun.*.jsonl') for x in map(json.loads, open(f)) if 'died' not in x); again = len({k[0] for k, v in S.items() if v > 1}); died = sum('died' in x for f in glob.glob(f'{D}/begun.*.jsonl') for x in map(json.loads, open(f)))
    for g in G:
        g.pop('winner'); [n.update(t) for t in g['trouble'].values()]
        if some(g): g['log'] = L.get((g['pair'], g['g']))
    json.dump({'sheets': sheets, 'games': G}, open(f'{D}/faults.json', 'w'))
    print(f"{len(G)} games {sheets}, {sum(map(hard, G))} with a fault, {sum(map(some, G)) - sum(map(hard, G))} only a hidden trap or seal; {dict(n) or 'nothing'}; slowest {max(max(g['slow']) for g in G)}, preview {max(max(g['slowPv']) for g in G)} ms" + (f'; {again} pairs begun again' if again else '') + (f'; A FAULT: THE RUNNER BROKE {died} times, see begun.*.jsonl' if died else ''))
