#!/usr/bin/env python3
"""Writes a Showdown battle log with the players' names and the chat taken out, for the page's sample game.

    python3 -I web/anon_log.py REPLAYS.jsonl REPLAY_ID > web/sample.log

REPLAYS.jsonl: fetched replays, one JSON object a line with "id" and "log" (tools/logs/fetch_replays.py's format).
Lines that carry names or chat (joins, leaves, chat, HTML, raw messages, timers) are dropped; the two names left (in
|player| and |win|) become "Player 1" and "Player 2". The log is data: parsed, never run.
"""
import json
import sys

DROP = ('j', 'J', 'l', 'L', 'n', 'N', 'c', 'c:', 'chat', 'raw', 'html', 'uhtml', 'uhtmlchange', 'inactive',
        'inactiveoff', '-message', 'bigerror', 'error', 'debug')


def anonymize(log):
    names = {}
    for line in log.split('\n'):
        p = line.split('|')
        if len(p) > 3 and p[1] == 'player' and p[3]:
            names[p[3]] = 'Player 1' if p[2] == 'p1' else 'Player 2'
    out = []
    for line in log.split('\n'):
        p = line.split('|')
        if len(p) > 1 and p[1] in DROP:
            continue
        if len(p) > 1 and p[1] == 'player' and len(p) > 4:
            p[4] = ''  # avatar
        line = '|'.join(p)
        for n, a in sorted(names.items(), key=lambda x: -len(x[0])):
            line = line.replace(n, a)
        out.append(line)
    text = '\n'.join(out)
    left = [n for n in names if n in text]
    if left:
        raise SystemExit(f'a name is still in the log: {left}')
    return text


def main():
    path, rid = sys.argv[1], sys.argv[2]
    for line in open(path, encoding='utf-8'):
        r = json.loads(line)
        if r['id'].endswith(rid):
            sys.stdout.write(anonymize(r['log']))
            return
    raise SystemExit(f'no replay {rid}')


if __name__ == '__main__':
    main()
