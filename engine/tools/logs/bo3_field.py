#!/usr/bin/env python3
"""The teams our bots meet in best of three, with their open sheets: a field for tools/swarm/compare.sh.

    python3 -I tools/logs/bo3_field.py BO3_JSON OUT_DIR --cache DIR [--since 2026-12-25] [--top 40] [--each 12]

BO3_JSON is origin/main's ladder/bo3.json. For the --top sixes met most often since --since, up to --each of the newest games' public
replays are fetched into --cache (they hold players' names: keep that folder out of the repository). OUT_DIR gets, as `ladder-opponents.py --field`
makes them, a list a team (the newest sheet shown most often; stat points aren't on a sheet, so they are the most used ones with that nature),
previews.json (how they led in those games, what they brought in all of them) and weights.json. Teams are named by their six, never by player.
"""
import argparse, collections, json, os, re, time, urllib.request

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('bo3'); ap.add_argument('out'); ap.add_argument('--cache', required=True); ap.add_argument('--since', default='2026-12-25')
ap.add_argument('--top', type=int, default=40); ap.add_argument('--each', type=int, default=12)
opt = ap.parse_args()
DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'data')
USAGE = json.load(open(os.path.join(DATA, 'usage.json')))['species']
ident = lambda s: re.sub('[^a-z0-9]', '', s.lower())
USAGE = {ident(k): v for k, v in USAGE.items()}
STATS = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe']
words = lambda s: re.sub(r'(?<=[a-z])(?=[A-Z])', ' ', s)   # the engine and Showdown read names by their letters alone


def log(url):
    """A public replay's log without its |player| and chat lines, from the cache if it is there; None if it can't be had."""
    f = os.path.join(opt.cache, url.rsplit('/', 1)[1] + '.log')
    if not os.path.exists(f):
        try:
            req = urllib.request.Request(url + '.log', headers={'User-Agent': 'vgc-engine-replay-reader'})
            text = urllib.request.urlopen(req, timeout=30).read().decode()
        except Exception as e:
            print('no replay', url, e); return None
        open(f, 'w').write(text); time.sleep(0.25)
    return open(f).read().split('\n')


def points(species, nature):
    """The most used stat points with this nature, else the most used."""
    s = [(*x[0].split(':'), x[1]) for x in USAGE.get(ident(species), {}).get('spreads') or []]
    fit = [x for x in s if ident(x[0]) == ident(nature)] or s
    return [int(v) for v in max(fit, key=lambda x: x[2])[1].split('/')] if fit else [32, 0, 0, 0, 0, 2]


def main():
    os.makedirs(opt.cache, exist_ok=True); os.makedirs(opt.out, exist_ok=True)
    matches = [m for m in json.load(open(opt.bo3))['matches'] if m['date'] >= opt.since and len(m.get('oppTeam') or []) == 6]
    met = collections.defaultdict(list)
    for m in matches:
        met[tuple(sorted(m['oppTeam']))].append(m)
    top = sorted(met, key=lambda k: (-len(met[k]), k))[:opt.top]
    previews, weights = {}, {}
    for n, six in enumerate(top, 1):
        games = [g for m in sorted(met[six], key=lambda m: m['date'], reverse=True) for g in m['games']]
        sheets, leads = collections.Counter(), collections.Counter()
        for url in [g['replay'] for g in games if g.get('replay')][:opt.each]:
            lines = log(url) or []
            for l in lines:
                f = l.split('|')
                if l.startswith('|showteam|') and tuple(sorted(p.split('|')[1] or p.split('|')[0] for p in l.split('|', 3)[3].split(']'))) == six:
                    side = f[2]; sheets[l.split('|', 3)[3]] += 1
                    seen = []
                    for x in lines:
                        if x.startswith('|turn|1'):
                            break
                        if x.startswith(f'|switch|{side}'):
                            seen.append(x.split('|')[3].split(',')[0])
                    if len(seen) == 2:
                        leads['+'.join(sorted(seen))] += 1
        if not sheets:
            print('no sheet', '/'.join(six)); continue
        name = f'f{n:02}-' + '-'.join(ident(s)[:8] for s in six[:3])
        text = [f'# Best-of-three field: {" / ".join(six)}', '# Open sheet; stat points: the most used with that nature (engine/tools/logs/bo3_field.py)', '']
        for p in sheets.most_common(1)[0][0].split(']'):
            q = p.split('|')
            evs = ' / '.join(f'{v} {s}' for v, s in zip(points(q[1] or q[0], q[5]), STATS) if v)
            text += [f'{q[1] or q[0]} @ {words(q[2])}', f'Ability: {words(q[3])}', 'Level: 50', f'EVs: {evs}', f'{q[5]} Nature', *[f'- {words(m)}' for m in q[4].split(',')], '']
        open(os.path.join(opt.out, name + '.txt'), 'w').write('\n'.join(text))
        brought = collections.Counter(s for g in games for s in g.get('oppBrought') or [])
        previews[name] = {'games': len(games), 'leads': dict(leads.most_common()), 'seen': dict(brought.most_common())}
        weights[name] = round(len(met[six]) / len(matches), 5)
    json.dump(previews, open(os.path.join(opt.out, 'previews.json'), 'w'), indent=1)
    json.dump({'since': opt.since, 'games': len(matches), 'teams': len(met), 'covered': round(sum(weights.values()), 3), 'weights': weights},
              open(os.path.join(opt.out, 'weights.json'), 'w'), indent=1)
    print(len(weights), 'teams,', round(sum(weights.values()), 3), 'of', len(matches), 'matches')


main()
