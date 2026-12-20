#!/usr/bin/env python3
"""Turn-by-turn advice for a game played elsewhere (Pokémon Champions on the Switch, a Showdown game in a browser).

    python3 tools/advise.py --team MY_TEAM.txt --opp "Latios, Heatran, Terrakion, Kingambit, Garchomp, Rillaboom"
           [--opp-sheet OPP_TEAM.txt] [--ms 3000] [--threads 4]

You type what you see; the engine says what to do. Names are matched loosely ("lat" = Latios when unambiguous;
"me"/"opp" choose the side). Commands:

  preview                       which four to bring and who leads
  bring A B C D                 your four (first two lead), by name or 1-6 in your team's order
  lead X Y                      the opponent's leads
  go [MS]                       advice for this turn (also: just press Enter)
  hp NAME PCT                   HP left in percent (yours or theirs), e.g.  hp lat 54
  faint NAME                    a Pokémon fainted
  sw SLOT NAME                  a switch: SLOT is a1/a2 (yours, left/right) or b1/b2 (theirs), e.g.  sw b2 terrakion
  status NAME brn|par|slp|frz|psn|tox|none
  boost NAME STAT N             set a stat stage (atk def spa spd spe), e.g.  boost lat spa 1
  move NAME MOVE                a move the opponent revealed (closed sheets)
  item NAME ITEM|none           an item revealed or used up
  ability NAME ABILITY
  mega me|opp                   a side's Mega Evolution is used (the Pokémon's forme changes on its own next turn)
  tw me|opp N, screens SIDE reflect|light N, tr N, weather sun|rain|sand|snow|none N, terrain T|none N
  turn                          next turn (counts down Tailwind, Trick Room, weather and terrain by one)
  state                         print the state the engine sees
  undo                          take back the last command
  quit
"""
import argparse, copy, json, os, re, shlex, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENGINE = os.environ.get('VGC_ENGINE', os.path.join(ROOT, 'target', 'release', 'engine'))
STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe']


def to_id(s):
    return re.sub(r'[^a-z0-9]', '', s.lower())


def parse_paste(text):
    """Showdown paste -> list of sets (ids)."""
    sets = []
    for block in re.split(r'\n\s*\n', text.strip()):
        lines = [l.strip() for l in block.strip().splitlines() if l.strip() and not l.startswith('===')]
        if not lines:
            continue
        head = lines[0]
        item = ''
        if ' @ ' in head:
            head, item = head.split(' @ ', 1)
        head = re.sub(r'\s*\((M|F)\)\s*$', '', head)
        m = re.match(r'^(.*?)\s*\(([^()]+)\)$', head)
        species = m.group(2) if m and len(m.group(2)) > 1 else head
        s = {'species': to_id(species), 'name': species.strip(), 'item': to_id(item), 'ability': '', 'moves': [],
             'nature': 'serious', 'sp': {k: 0 for k in STATS}}
        for l in lines[1:]:
            if l.startswith('Ability:'):
                s['ability'] = to_id(l[8:])
            elif l.startswith('EVs:'):
                for part in l[4:].split('/'):
                    n, st = part.split()
                    st = {'hp': 'hp', 'atk': 'atk', 'def': 'def', 'spa': 'spa', 'spd': 'spd', 'spe': 'spe'}[st.lower()]
                    s['sp'][st] = int(n)
            elif l.endswith('Nature'):
                s['nature'] = to_id(l.split()[0])
            elif l.startswith('- '):
                s['moves'].append(to_id(l[2:]))
        sets.append(s)
    return sets


class Engine:
    def __init__(self):
        self.p = subprocess.Popen([ENGINE], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, bufsize=1)

    def ask(self, cmd):
        self.p.stdin.write(cmd + '\n')
        self.p.stdin.flush()
        out = []
        while True:
            line = self.p.stdout.readline()
            if not line:
                break
            line = line.rstrip('\n')
            out.append(line)
            if line.startswith('policy') or line.startswith('bestmove default'):
                break
        return out


class Game:
    def __init__(self, team, opp_names, opp_sheet):
        self.team = team
        self.opp = []
        for i, n in enumerate(opp_names):
            sheet = next((s for s in opp_sheet if s['species'] == to_id(n)), None) if opp_sheet else None
            o = {'species': to_id(n), 'name': n.strip(), 'item': '?', 'ability': '', 'moves': [], 'hpPercent': 100,
                 'status': '', 'boosts': {}, 'revealed': False, 'fainted': False}
            if sheet:
                o.update(item=sheet['item'], ability=sheet['ability'], moves=list(sheet['moves']))
            self.opp.append(o)
        self.cts = not opp_sheet
        self.mine = None  # brought four: dicts with hpPercent etc.
        self.slots = {'a': [None, None], 'b': [None, None]}  # indices into mine / opp
        self.field = {'weather': '', 'weatherTurns': 0, 'terrain': '', 'terrainTurns': 0, 'trickRoom': 0, 'gravity': 0}
        self.cond = {'a': {}, 'b': {}}
        self.mega = {'a': False, 'b': False}
        self.turn = 1

    # name lookup
    def find(self, name, side=None):
        key = to_id(name)
        cands = []
        if side in (None, 'a') and self.mine:
            cands += [('a', i, m) for i, m in enumerate(self.mine) if m['species'].startswith(key) or to_id(m['name']).startswith(key)]
        if side in (None, 'b'):
            cands += [('b', i, m) for i, m in enumerate(self.opp) if m['species'].startswith(key) or to_id(m['name']).startswith(key)]
        exact = [c for c in cands if c[2]['species'] == key]
        if len(exact) == 1:
            return exact[0]
        if len(cands) != 1:
            raise ValueError(f'"{name}" matches {len(cands)} Pokémon' + (': ' + ', '.join(c[2]['name'] for c in cands) if cands else ''))
        return cands[0]

    def bring(self, names):
        picks = []
        for n in names:
            if n.isdigit():
                picks.append(int(n) - 1)
            else:
                key = to_id(n)
                picks.append(next(i for i, s in enumerate(self.team) if s['species'].startswith(key)))
        self.mine = []
        for i in picks:
            s = copy.deepcopy(self.team[i])
            s.update(hpPercent=100, status='', boosts={}, fainted=False)
            self.mine.append(s)
        self.slots['a'] = [0, 1]

    def state(self, request='move'):
        if request == 'teampreview':
            mine = [dict(s, hpPercent=100) for s in self.team]
            for i, m in enumerate(mine):
                m['active'] = None
            opp = [dict(o, active=None) for o in self.opp]
            sides = [{'pokemon': mine, 'conditions': {}, 'megaUsed': False},
                     {'pokemon': opp, 'conditions': {}, 'megaUsed': False}]
            return {'request': 'teampreview', 'side': 0, 'turn': 0, 'field': self.field, 'sides': sides, 'cts': self.cts}

        def side_list(key, mons):
            act = self.slots[key]
            order = [i for i in act if i is not None] + [i for i in range(len(mons)) if i not in act]
            out = []
            for i in order:
                m = dict(mons[i])
                m['active'] = act.index(i) if i in act else None
                m.pop('name', None)
                out.append(m)
            return out, order

        mine, self.order_a = side_list('a', self.mine)
        opp, self.order_b = side_list('b', self.opp)
        for o in opp:
            if o['active'] is not None or o.get('fainted'):
                o['revealed'] = True
        sides = [{'pokemon': mine, 'conditions': self.cond['a'], 'megaUsed': self.mega['a']},
                 {'pokemon': opp, 'conditions': self.cond['b'], 'megaUsed': self.mega['b']}]
        st = {'request': request, 'side': 0, 'turn': self.turn, 'field': self.field, 'sides': sides, 'cts': self.cts}
        if request == 'switch':
            st['forceSwitch'] = [self.slots['a'][k] is None or self.mine[self.slots['a'][k]]['fainted'] for k in range(2)]
        return st

    def explain(self, choice):
        """Showdown choice syntax -> words."""
        if choice.startswith('team '):
            idx = [int(c) - 1 for c in choice[5:].strip()]
            names = [self.team[i]['name'] for i in idx]
            return f'lead {names[0]} + {names[1]}, back {", ".join(names[2:])}'
        parts = [p.strip() for p in choice.split(',')]
        act = list(self.slots['a'])
        words = []
        for slot in range(2):
            if not parts:
                break
            i = act[slot]
            if i is None:
                if parts[0] == 'pass':
                    parts.pop(0)
                continue
            me = self.mine[i]
            p = parts.pop(0)
            if p == 'pass':
                continue
            toks = p.split()
            if toks[0] == 'move':
                mv = me['moves'][int(toks[1]) - 1]
                tgt = ''
                rest = toks[2:]
                if rest and re.match(r'^-?\d$', rest[0]):
                    t = int(rest.pop(0))
                    if t > 0:
                        o = self.slots['b'][t - 1]
                        tgt = ' -> ' + (self.opp[o]['name'] if o is not None else f'foe {t}')
                    else:
                        tgt = ' -> ' + self.mine[act[-t - 1]]['name'] + (' (self)' if -t - 1 == slot else ' (ally)')
                mega = ' + MEGA' if rest and rest[0].startswith('mega') else ''
                words.append(f'{me["name"]}: {mv}{tgt}{mega}')
            elif toks[0] == 'switch':
                new = self.mine[self.order_a[int(toks[1]) - 1]]['name']
                words.append(f'{me["name"]}{" (fainted)" if me["fainted"] else ""}: send in {new}' if me['fainted']
                             else f'{me["name"]}: switch to {new}')
            else:
                words.append(f'{me["name"]}: {p}')
        return ' | '.join(words)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--team', required=True)
    ap.add_argument('--opp', required=True, help='the opponent\'s six, comma separated')
    ap.add_argument('--opp-sheet', help='the opponent\'s open team sheet as a paste')
    ap.add_argument('--ms', type=int, default=3000)
    ap.add_argument('--threads', type=int, default=os.cpu_count() or 1)
    ap.add_argument('--dets', type=int, default=8,
                    help='closed sheets: how many guesses at the opponent\'s sets the engine plays against at once')
    ap.add_argument('--script', help='read commands from this file first (for testing)')
    a = ap.parse_args()
    team = parse_paste(open(a.team).read())
    sheet = parse_paste(open(a.opp_sheet).read()) if a.opp_sheet else None
    g = Game(team, [x for x in a.opp.split(',') if x.strip()], sheet)
    eng = Engine()
    history = []
    lines = open(a.script).read().splitlines() if a.script else []

    def advise(request, ms):
        st = g.state(request)
        cmd = (f'teampreview {json.dumps(st)} movetime {ms} threads {a.threads}' if request == 'teampreview'
               else f'position {json.dumps(st)}\ngo movetime {ms} threads {a.threads}' + ('' if sheet else f' dets {a.dets}'))
        out = eng.ask(cmd)
        for l in out:
            if l.startswith('info error'):
                print(' ', l)
            if l.startswith('info oppbring '):
                ob = json.loads(l[len('info oppbring '):])
                print('  they likely lead: ' + ', '.join(f'{" + ".join(e["lead"])} {e["p"] * 100:.0f}%' for e in ob['leads'][:3]))
                ms = sorted(ob['mons'], key=lambda m: -m['bring'])
                print('  they likely bring: ' + ', '.join(f'{m["name"]} {m["bring"] * 100:.0f}%' for m in ms))
                continue
            if l.startswith('info'):
                m = re.search(r'value ([\d.]+)', l)
                if m:
                    print(f'  win chance against a typical player: {float(m.group(1)) * 100:.0f}%')
            if l.startswith('policy'):
                pol = json.loads(l[7:])
                for e in pol[:5]:
                    print(f'  {e["p"] * 100:4.0f}%  {g.explain(e["choice"])}')
            if l.startswith('bestmove'):
                print(f'  play: {g.explain(l[9:].strip())}')

    while True:
        try:
            line = lines.pop(0) if lines else input('> ')
            if lines or a.script:
                print('>', line)
        except EOFError:
            break
        w = shlex.split(line) if line.strip() else ['go']
        cmd, args = w[0].lower(), w[1:]
        try:
            snap = copy.deepcopy(g.__dict__)
            if cmd in ('quit', 'exit', 'q'):
                break
            elif cmd == 'undo':
                if history:
                    g.__dict__ = history.pop()
                continue
            elif cmd == 'preview':
                advise('teampreview', int(args[0]) if args else a.ms * 2)
                continue
            elif cmd == 'bring':
                g.bring(args)
            elif cmd == 'lead':
                g.slots['b'] = [g.find(n, 'b')[1] for n in args[:2]]
            elif cmd == 'go':
                need = g.mine and any(i is None or g.mine[i]['fainted'] for i in g.slots['a']) and \
                    any(not m['fainted'] and i not in g.slots['a'] for i, m in enumerate(g.mine))
                advise('switch' if need else 'move', int(args[0]) if args else a.ms)
                continue
            elif cmd == 'hp':
                side, i, m = g.find(args[0])
                m['hpPercent'] = float(args[1])
                if m['hpPercent'] <= 0:
                    m['fainted'] = True
            elif cmd == 'faint':
                side, i, m = g.find(args[0])
                m['fainted'] = True
                m['hpPercent'] = 0
            elif cmd == 'sw':
                side, k = args[0][0], int(args[0][1]) - 1
                s2, i, m = g.find(args[1], side)
                g.slots[side][k] = i
            elif cmd == 'status':
                side, i, m = g.find(args[0])
                m['status'] = '' if args[1] == 'none' else args[1]
            elif cmd == 'boost':
                side, i, m = g.find(args[0])
                m['boosts'][args[1]] = int(args[2])
            elif cmd == 'move':
                side, i, m = g.find(args[0], 'b')
                if to_id(args[1]) not in m['moves']:
                    m['moves'].append(to_id(args[1]))
            elif cmd == 'item':
                side, i, m = g.find(args[0])
                m['item'] = '' if args[1] == 'none' else to_id(args[1])
            elif cmd == 'ability':
                side, i, m = g.find(args[0])
                m['ability'] = to_id(args[1])
            elif cmd == 'mega':
                g.mega['a' if args[0] == 'me' else 'b'] = True
            elif cmd == 'tw':
                g.cond['a' if args[0] == 'me' else 'b']['tailwind'] = int(args[1])
            elif cmd == 'screens':
                g.cond['a' if args[0] == 'me' else 'b']['reflect' if args[1].startswith('r') else 'lightscreen'] = int(args[2])
            elif cmd == 'tr':
                g.field['trickRoom'] = int(args[0])
            elif cmd == 'weather':
                names = {'sun': 'sunnyday', 'rain': 'raindance', 'sand': 'sandstorm', 'snow': 'snowscape', 'none': ''}
                g.field['weather'] = names[args[0]]
                g.field['weatherTurns'] = int(args[1]) if len(args) > 1 else 5
            elif cmd == 'terrain':
                g.field['terrain'] = '' if args[0] == 'none' else to_id(args[0]) + ('' if args[0].endswith('terrain') else 'terrain')
                g.field['terrainTurns'] = int(args[1]) if len(args) > 1 else 5
            elif cmd == 'turn':
                g.turn += 1
                for s in 'ab':
                    for k in list(g.cond[s]):
                        g.cond[s][k] = max(0, g.cond[s][k] - 1)
                for k in ('trickRoom', 'weatherTurns', 'terrainTurns', 'gravity'):
                    g.field[k] = max(0, g.field[k] - 1)
                if g.field['weatherTurns'] == 0:
                    g.field['weather'] = ''
                if g.field['terrainTurns'] == 0:
                    g.field['terrain'] = ''
            elif cmd == 'state':
                print(json.dumps(g.state(), indent=1))
                continue
            elif cmd in ('help', '?'):
                print(__doc__)
                continue
            else:
                print('unknown command; "help" lists them')
                continue
            history.append(snap)
        except (ValueError, IndexError, KeyError, StopIteration) as e:
            print('  ?', e or 'bad command')
    eng.ask('quit') if False else None


if __name__ == '__main__':
    main()
