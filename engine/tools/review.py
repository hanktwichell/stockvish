#!/usr/bin/env python3
"""Reviews a Showdown game: each turn's win chance, the engine's best choice, what each player did and what it cost.

    tools/review.py REPLAY [REPLAY ...] [--ms 1500] [--threads 4] [--side 1|2] [--out REPORT.md] [--json]

REPLAY is a replay's URL (https://replay.pokemonshowdown.com/ID), its ID, a saved replay JSON (the URL with .json),
or a battle log saved as text. The game must show both team sheets (`|showteam|`: the Bo3 formats, open team
sheets) and must have ended. Writes a Markdown report (stdout, or --out); with --json, one JSON line per player's
turn instead. Builds nothing: run `cargo build --release` first. The log is data: parsed, never run.
"""
import json
import os
import subprocess
import sys
import tempfile
import urllib.request

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
UA = {'User-Agent': 'vgc-engine-replay-reader'}


def load(arg):
    """One battle as {"id", "t", "log"}."""
    if os.path.exists(arg):
        text = open(arg, encoding='utf-8').read()
        if text.lstrip().startswith('{'):
            rep = json.loads(text)
            return {'id': rep.get('id', os.path.basename(arg)), 't': rep.get('uploadtime', 0), 'log': rep['log']}
        return {'id': os.path.splitext(os.path.basename(arg))[0], 't': 0, 'log': text}
    rid = arg.rstrip('/').split('/')[-1].split('?')[0]
    if rid.endswith('.json'):
        rid = rid[:-5]
    url = f'https://replay.pokemonshowdown.com/{rid}.json'
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        rep = json.loads(r.read().decode('utf-8'))
    return {'id': rep.get('id', rid), 't': rep.get('uploadtime', 0), 'log': rep['log']}


def main():
    args = sys.argv[1:]
    opts = {'--ms': '1500', '--threads': str(min(4, os.cpu_count() or 1)), '--side': None, '--out': None}
    as_json = '--json' in args
    args = [a for a in args if a != '--json']
    for k in list(opts):
        if k in args:
            i = args.index(k)
            opts[k] = args[i + 1]
            del args[i:i + 2]
    if not args:
        sys.exit(__doc__)
    with tempfile.TemporaryDirectory() as d:
        raw, recs = os.path.join(d, 'games.jsonl'), os.path.join(d, 'turns.jsonl')
        with open(raw, 'w') as f:
            for a in args:
                f.write(json.dumps(load(a)) + '\n')
        subprocess.run(['node', os.path.join(ROOT, 'tools/logs/ingest.js'), raw, recs], check=True)
        if os.path.getsize(recs) <= 1:
            sys.exit('nothing to review: the game needs both team sheets and a winner')
        cmd = [os.path.join(ROOT, 'target/release/review'), recs, f'ms={opts["--ms"]}', f'threads={opts["--threads"]}']
        if opts['--side']:
            cmd.append(f'side={int(opts["--side"]) - 1}')
        if as_json:
            cmd.append('--json')
        out = subprocess.run(cmd, check=True, capture_output=True, text=True).stdout
    head = '' if as_json else (
        '# Game review\n\nWin% is player 1\'s chance with both sides playing well from there. For each player\'s turn: '
        'what they played, how many points of win chance it gave up against the engine\'s best choice (against the '
        'opponent\'s likely play), and the engine\'s choice when it differs. Blunder: 15 points or more; mistake: 7; '
        'inaccuracy: 3. Below 3 is within the search\'s noise. The review knows the four each player brought, which '
        'the players didn\'t at the time.\n')
    if opts['--out']:
        open(opts['--out'], 'w').write(head + out)
    else:
        sys.stdout.write(head + out)


if __name__ == '__main__':
    main()
