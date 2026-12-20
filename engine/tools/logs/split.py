#!/usr/bin/env python3
"""Turns a VGC-Bench log file ({"battle-id": [epoch, "log"]}, Hugging Face cameronangliss/vgc-battle-logs) into
JSONL, one battle per line ({"id", "t", "log"}), the input of tools/logs/ingest.js.

    split.py IN.json OUT.jsonl [--parts N]

With --parts N the battles go round-robin into N files OUT_00.jsonl ... (to ingest in parallel).
"""
import json
import sys


def main():
    args = sys.argv[1:]
    parts = 1
    if '--parts' in args:
        i = args.index('--parts')
        parts = int(args[i + 1])
        del args[i:i + 2]
    src, dst = args
    with open(src) as f:
        data = json.load(f)
    if parts == 1:
        outs = [open(dst, 'w')]
    else:
        stem = dst[:-6] if dst.endswith('.jsonl') else dst
        outs = [open(f'{stem}_{k:02d}.jsonl', 'w') for k in range(parts)]
    for n, (bid, (t, log)) in enumerate(data.items()):
        outs[n % parts].write(json.dumps({'id': bid, 't': t, 'log': log}) + '\n')
    for o in outs:
        o.close()
    print(f'{len(data)} battles', file=sys.stderr)


if __name__ == '__main__':
    main()
