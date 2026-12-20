#!/usr/bin/env python3
"""Downloads public Showdown replays of a format into JSONL, one battle per line ({"id", "t", "log"}), the input of
tools/logs/ingest.js.

    fetch_replays.py FORMAT OUT.jsonl [--pages N] [--no-bots] [--delay S] [--stop-known K]

Pages back through replay.pokemonshowdown.com's search (newest first, 51 a page) and fetches each replay's log.
Replays already in OUT are skipped, so a later run adds the new ones; with --stop-known K it stops after K pages
in a row with nothing new (a refresh reaches the replays it already has). With --no-bots, battles where a player's
name contains "bot" are left out. Only open-team-sheet formats (the Bo3 ones: `|showteam|` lines) are usable by
ingest.js. The logs are data: they are parsed, never run.
"""
import json
import os
import sys
import time
import urllib.parse
import urllib.request

BASE = 'https://replay.pokemonshowdown.com'
UA = {'User-Agent': 'vgc-engine-replay-reader'}


def get_json(url, tries=4):
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return json.loads(r.read().decode('utf-8'))
        except Exception as e:  # network hiccups: wait and retry
            if k == tries - 1:
                raise
            time.sleep(3 * (k + 1))


def main():
    args = sys.argv[1:]
    opts = {'--pages': 50, '--delay': 0.25, '--stop-known': 0}
    no_bots = '--no-bots' in args
    args = [a for a in args if a != '--no-bots']
    for k in list(opts):
        if k in args:
            i = args.index(k)
            opts[k] = type(opts[k])(args[i + 1])
            del args[i:i + 2]
    fmt, out = args
    seen = set()
    if os.path.exists(out):
        with open(out) as f:
            for line in f:
                seen.add(json.loads(line)['id'])
    added = skipped = 0
    before = None
    stale = 0
    with open(out, 'a') as f:
        for page in range(opts['--pages']):
            q = {'format': fmt}
            if before:
                q['before'] = before
            res = get_json(f'{BASE}/search.json?{urllib.parse.urlencode(q)}')
            if not res:
                break
            new_here = added
            for r in res[:50]:
                if r['id'] in seen or r.get('private'):
                    continue
                if no_bots and any('bot' in p.lower() for p in r.get('players', [])):
                    skipped += 1
                    continue
                time.sleep(opts['--delay'])
                try:
                    rep = get_json(f"{BASE}/{r['id']}.json")
                except Exception as e:
                    print(f"  {r['id']}: {e}", file=sys.stderr)
                    continue
                f.write(json.dumps({'id': r['id'], 't': rep.get('uploadtime', r['uploadtime']), 'log': rep['log'],
                                    'rating': rep.get('rating')}) + '\n')
                seen.add(r['id'])
                added += 1
            f.flush()
            print(f'page {page + 1}: {added} added, {skipped} bot battles left out', file=sys.stderr)
            if len(res) < 51:
                break
            stale = stale + 1 if added == new_here else 0
            if opts['--stop-known'] and stale >= opts['--stop-known']:
                break
            before = res[49]['uploadtime']  # (a repeat at the same time is skipped as seen)
            time.sleep(opts['--delay'])


if __name__ == '__main__':
    main()
