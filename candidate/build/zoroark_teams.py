"""zoroark_teams.py TEAMFILE OUT: teams for the disguise fault. Every team of the development list with a Zoroark, changed so that two teammates (never one with a Mega Stone) hold a Choice Scarf and Choice Specs: Zoroark then often stands beside the Pokémon it is disguised as, whose choice lock it must not catch. Made for finding faults, not for strength."""
import re, sys, itertools
b = [x for x in re.split(r'(?m)^(?==== )', open(sys.argv[1]).read()) if 'zoroark' in x.lower()]; out = []
for t in b:
    head, *mons = re.split(r'\n\s*\n', t.strip()); mons = [m for m in mons if ' @ ' in m.split('\n')[0]]; item = lambda m: m.split('\n')[0].split(' @ ')[1].strip()
    held = {item(m) for m in mons}; z = next(i for i, m in enumerate(mons) if 'zoroark' in m.split('\n')[0].lower())
    put = lambda m, x: '\n'.join([m.split('\n')[0].split(' @ ')[0] + ' @ ' + x] + m.split('\n')[1:])
    free = [i for i, m in enumerate(mons) if i != z and not re.search(r'ite( [XYZ])?$', item(m)) and 'Protect' not in m] or [i for i, m in enumerate(mons) if i != z and not re.search(r'ite( [XYZ])?$', item(m))]
    for k, two in enumerate(list(itertools.permutations(free, 2))[:4]):
        n = [put(m, 'Choice Scarf') if i == two[0] else put(m, 'Choice Specs') if i == two[1] else put(m, 'Focus Sash' if not any(item(x) == 'Focus Sash' for j, x in enumerate(mons) if j != z and j not in two) else 'Life Orb') if i == z else m for i, m in enumerate(mons)]
        # everyone else keeps their item unless it is one of the two
        n = [put(m, 'Sitrus Berry') if i not in two and i != z and item(m) in ('Choice Scarf', 'Choice Specs') else m for i, m in enumerate(n)]
        if len({item(m) for m in n}) == len(n): out.append(head.replace(' ===', f'z{k} ===') + '\n\n' + '\n\n'.join(n) + '\n')
open(sys.argv[2], 'w').write('\n'.join(out)); print(len(b), 'teams with a Zoroark,', len(out), 'made')
