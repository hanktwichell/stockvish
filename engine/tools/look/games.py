#!/usr/bin/env python3
"""Real ladder games as "our plan, their leads, who won", for the preview network (README.md).

  python3 -I games.py GAMES.json LOGS_DIR OUT_DIR [SHEETS_DIR...]

GAMES.json, LOGS_DIR: the integrator's `ladder/games.json` and `ladder/logs` (main). SHEETS_DIR: opponents' lists with their `previews.json` (default `../swarm/field ../swarm/now`,
a later one winning). Their sets come from those lists and what they had in the back from how often they bring each, never from the game itself: a game shows more of a team the longer it
lasts, and a network trained on that learns to read the ending. Games against other sixes are left out. Writes OUT_DIR/games.tsv, ours.txt and foes.txt (`src/bin/lookcheck.rs`)."""
import collections, glob, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
ident = lambda s: re.sub('[^a-z0-9]', '', s.lower())
ALIAS = {'Recommended S (ladder Snow)': 'Team S (ladder Snow)'}


def species(paste):
    out = []
    for block in re.split(r'\n\s*\n', re.sub(r'(?m)^(#|===).*(\n|$)', '', paste).strip()):
        head = block.strip().split('\n')[0].split('@')[0].strip(); m = re.search(r'\(([^)]{3,})\)', head)
        out.append(ident(m.group(1) if m else re.sub(r'\([MF]\)', '', head)))
    return out


def our_teams():
    teams = {}
    for pat in ('engine/teams/**/*.txt', 'engine/data/teams_*.txt', 'teams/**/*.txt', 'teambuilder/**/*.txt', 'tyranitar/teams/**/*.txt'):
        for f in sorted(glob.glob(os.path.join(ROOT, pat), recursive=True)):
            for part in re.split(r'(?m)^(?====)', open(f, errors='ignore').read()):
                if part.startswith('==='):
                    head, _, body = part.partition('\n'); name = re.sub(r'^\[[^\]]*\]\s*', '', head.strip('= ')).split('/', 1)[-1]; six = species(body)
                    if len(six) == 6: teams.setdefault(name, (body.strip(), six))
    return teams


def their_teams(dirs):
    teams = {}
    for d in dirs:
        seen = json.load(open(os.path.join(d, 'previews.json')))
        for f in sorted(glob.glob(os.path.join(d, 'f*.txt'))):
            paste = re.sub(r'(?m)^#.*\n', '', open(f).read()).strip(); six = species(paste); name = os.path.basename(f)[:-4]
            teams[tuple(sorted(six))] = (os.path.basename(os.path.normpath(d)) + '-' + name, paste, six, seen.get(name, {}).get('seen', {}))
    return teams


def place(six, x):
    same = [i for i, y in enumerate(six) if y == x] or [i for i, y in enumerate(six) if y.startswith(x) or x.startswith(y)]
    return same[0] if same else None


def pairs(l):
    return [(a, b) for i, a in enumerate(l) for b in l[i + 1:]]


def main():
    games, logs, out = sys.argv[1:4]
    ours, theirs = our_teams(), their_teams(sys.argv[4:] or [os.path.join(HERE, '../swarm', d) for d in ('field', 'now')])
    rows, left, us, them = [], collections.Counter(), {}, {}
    for g in json.load(open(games))['games']:
        name = ALIAS.get(g['team'], g['team']); foe = theirs.get(tuple(sorted(map(ident, g['oppTeam'])))); log = os.path.join(logs, os.path.basename(g['log'] or '-'))
        why = 'no result' if g['result'] not in ('win', 'loss') else 'our team unknown' if name not in ours else 'their sets unknown' if not foe else 'no log' if not os.path.exists(log) else None
        if why: left[why] += 1; continue
        leads = {'p1': [], 'p2': []}
        for l in open(log, errors='ignore'):
            if l.startswith('|turn|'): break
            if l.startswith(('|switch|', '|drag|')): f = l.split('|'); leads[f[2][:2]].append(ident(f[3].split(',')[0]))
        six = ours[name][1]; fits = []
        for a, b in (('p1', 'p2'), ('p2', 'p1')):
            x, y = [place(six, q) for q in leads[a]], [place(foe[2], q) for q in leads[b]]; sent = [place(six, ident(q)) for q in g['ourBrought'] or []]
            if None not in x + y + sent and len(set(x)) == len(x) == 2 == len(y) == len(set(y)) and len(set(sent + x)) <= 4: fits.append((x + [i for i in dict.fromkeys(sent) if i not in x], y))
        if len(fits) != 1: left['which side is ours, or its leads'] += 1; continue
        (mine, lead), foes = fits[0], foe[2]
        free = [i for i in range(6) if i not in mine]; rest = [[]] if len(mine) == 4 else [[i] for i in free] if len(mine) == 3 else [list(p) for p in pairs(free)]
        often = [0.3 + next((v for q, v in foe[3].items() if place([s], ident(q)) == 0), 0) for s in foes]
        back = [(i, j, often[i] * often[j]) for i, j in pairs([i for i in range(6) if i not in lead])]; z = sum(b[2] for b in back)
        us[name], them[foe[0]] = ours[name][0], foe[1]
        rows.append([os.path.basename(log)[:-4], name, foe[0], ','.join(''.join(map(str, mine + r)) + f':{1 / len(rest):.3f}' for r in rest), ''.join(map(str, lead)),
                     ','.join(f'{i}{j}:{w / z:.3f}' for i, j, w in back), int(g['result'] == 'win'), g['date'], g['opp'], g['bot'], g.get('oppRating') or 0])
    rows.sort(key=lambda r: (r[7], r[0])); os.makedirs(out, exist_ok=True)
    open(os.path.join(out, 'games.tsv'), 'w').write(''.join('\t'.join(map(str, r)) + '\n' for r in rows))
    for f, teams in (('ours.txt', us), ('foes.txt', them)):
        open(os.path.join(out, f), 'w').write('\n\n'.join(f'=== [gen9championsvgc2026regmd] {k} ===\n\n{b}' for k, b in teams.items()) + '\n')
    print(len(rows), 'games,', len(us), 'teams of ours,', len(them), 'of theirs; left out:', dict(left))


if __name__ == '__main__':
    main()
