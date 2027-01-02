"""clean.py DIR JOB UNITS: reads the clean games of pairs.sh (the final build against itself) from DIR/JOB.U.txz, U = 1 to UNITS (or `have`: every unit that is there): faults, slowest answers, refusals for something hidden, turns mended or odd (kept from job cleanf on), warm-ups, pairs begun again, program files. No score: both sides are the same."""
import sys, json, tarfile, collections, glob, re
D, J, U = sys.argv[1], sys.argv[2], sys.argv[3]; US = range(1, int(U) + 1) if U.isdigit() else sorted(int(re.search(r'\.(\d+)\.txz$', f).group(1)) for f in glob.glob(f'{D}/{J}.*.txz') if '.rec.' not in f); n = collections.Counter(); prog = collections.defaultdict(lambda: collections.defaultdict(list)); same = set(); run = collections.Counter(); seeds = set(); top = collections.Counter(); over = []; t = collections.Counter(); why = 0
broke = []; refused = []; twice = []; harness = collections.Counter(); kinds = collections.Counter()      # cleanh: units with the development teams and with the wide pool
for u in US:
    with tarfile.open(f'{D}/{J}.{u}.txz') as z:
        m = json.load(z.extractfile(f'{u}/match.json')); rd = lambda k: [json.loads(l) for x in z.getnames() if x.startswith(f'{u}/{k}.') and x.endswith('.jsonl') for l in z.extractfile(x).read().decode().splitlines()]; g, b = rd('games'), rd('begun'); err = [z.extractfile(x).read().decode() for x in z.getnames() if x.startswith(f'{u}/err.')]
    assert (m['job'], m['unit'], m['sheets']) == (J, u, 'cts' if u % 2 else 'ots') and m['seed'] not in seeds and m['new'] == m['old'], u; seeds.add(m['seed']); same.add(json.dumps([m['new'][0], m['new'][2], m['ms'], m['again'], m['pairs'], m['teams'] if J not in ('cleanh', 'cleanq', 'cleant', 'cleanu', 'cleani') else 'by unit'])); prog[m['new'][1]][m['sheets']].append(u); run[m.get('runner', 'before Dec 29, 10:18')] += 1
    harness[' '.join(m.get('harness', ['not written down']))] += 1; kinds[m['teams'] + (' (dev)' if u % 4 in (1, 2) else ' (wide)')] += 1
    assert sorted((x['pair'], x['g']) for x in g) == [(a, c) for a in range(m['pairs']) for c in (0, 1)], (u, len(g))
    warm = sum(e.count('warm-up:') for e in err); told = collections.Counter(w for e in err for l in e.splitlines() if l.startswith('info sims') for w in ('mended', 'odd') if l.endswith(' ' + w)); other = sum(1 for e in err for l in e.splitlines() if l.strip() and not l.startswith(('warm-up:', 'info sims', 'bestmove ', 'policy '))); s = collections.Counter((x['pair'], x['g']) for x in b if 'died' not in x); broke += [(u, x) for x in b if 'died' in x]
    if warm != 2: n['warm-ups beyond one a process'] += warm - 2
    n['other lines in the error logs'] += other; n['turns mended'] += told['mended']; n['turns odd (nothing fitted)'] += told['odd']; n['pairs begun again (recorded since unit 20)'] += len({k[0] for k, v in s.items() if v > 1}); n['games'] += len(g); n[m['sheets']] += len(g); n['moves'] += sum(sum(x['moves']) for x in g); n['draws'] += sum(x['winner'] is None for x in g)
    for x in g:
        for y in x['trouble'].values(): t.update(y)
        q = collections.Counter((y['who'], y['why']) for y in x.get('refused', [])); refused += [(u, x['pair'], x['g'], y['turn'], y['who'], y['choice'], y['why']) for y in x.get('refused', [])]; twice += [(u, x['pair'], x['g'], *k, v) for k, v in q.items() if v > 1]
        top['move'] = max(top['move'], *x['slow']); top['preview'] = max(top['preview'], *x['slowPv'])
        if max(x['slow']) > 3000 or max(x['slowPv']) > 8000: over.append((u, x['pair'], x['g'], x['slow'], x['slowPv']))
assert len(same) == 1, same
if J in ('cleanh', 'cleanq', 'cleant', 'cleanu', 'cleani'): print(len(US), 'units; teams', dict(kinds))
print(same.pop()); print(dict(n)); print('trouble:', dict(t) or 'none'); print('slowest ms:', dict(top), '| over 3 s a move or 8 s a preview:', over or 'none'); print(f'choices refused, whoever\'s: {len(refused)}' if 'not written down' not in harness else 'choices refused: see trouble, turns not written down'); [print('  ', *r) for r in refused]; print('the same refused again in one game:', twice or 'never') if 'not written down' not in harness else None; print('harness of both sides (harness.txt):', dict(harness)); print('the runner broke by itself (a fault):', broke or 'never'); print('runner:', dict(run))
for p, v in prog.items(): print('program', p, {k: f'{len(l)} units {l}' for k, l in v.items()})
