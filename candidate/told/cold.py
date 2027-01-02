"""cold.py OUT.csv DIR...: every start of our programs in the raw units of pairs.sh (any job, harness without told.patch): the previews of the warm-up game, which is the first thing a freshly started program does, against the previews of the first counted game of the same two programs.
One line a start: folder, unit, process, build's program, harness if written down, warm-up's two previews (ms), the next game's two previews, the difference of the slower ones. Prints the ones at least 300 ms slower and how all are spread. No score is read."""
import sys, tarfile, json, re, glob, os, statistics as S
out = open(sys.argv[1], 'w'); print('folder,unit,process,job,program,harness,machine,warm1,warm2,next1,next2,excess', file=out); R = []; none = 0
for d in sys.argv[2:]:
    for f in sorted(glob.glob(d + '/*.txz'), key=lambda f: (re.sub(r'\d+', '', f), int((re.findall(r'\.(\d+)\.txz$', f) or [0])[0]))):
        if '.rec.' in f: continue
        try:
            with tarfile.open(f) as z:
                N = z.getnames(); rd = lambda n: z.extractfile(n).read().decode().splitlines(); mj = [n for n in N if n.endswith('match.json')]; m = json.loads('\n'.join(rd(mj[0]))) if mj else {}
                for n in N:
                    k = re.search(r'err\.(\w+)\.log$', n)
                    if not k: continue
                    W = [l for l in rd(n) if l.startswith('warm-up:')]; g = [x for x in N if x.endswith(f'games.{k.group(1)}.jsonl')]
                    if not W: none += 1; continue
                    G = [json.loads(l) for l in rd(g[0])] if g else []
                    for i, w in enumerate(W):      # more than one: the process was started again; then the first line is compared with the first game, the others can't be placed
                        v = [int(x) for x in re.findall(r'\d+', w)][:2]; nx = G[0]['slowPv'] if G and i == 0 else [0, 0]; ex = max(v) - max(nx) if max(nx) else ''
                        R.append((os.path.basename(d.rstrip('/')), m.get('unit', '?'), k.group(1) + ('' if i == 0 else f' start {i + 1}'), m.get('job', '?'), (m.get('new') or ['', '?'])[1], '+'.join(m.get('harness', ['not written down'])), m.get('machine', '?'), *v, *nx, ex)); print(*R[-1], sep=',', file=out)
        except (tarfile.TarError, KeyError, EOFError) as e: print('unreadable', f, e)
out.close(); E = [r for r in R if r[-1] != '']; x = sorted(r[-1] for r in E); print(f'{len(R)} starts, {len(E)} with a next game, {none} processes without a warm-up line'); q = lambda p: x[min(len(x) - 1, int(p * len(x)))]
print(f'slower of the two warm-up previews less the slower of the next game: median {S.median(x):.0f} ms, 99% under {q(.99)}, largest {x[-1]}; at least 1,000 ms: {sum(v >= 1000 for v in x)}, 300 ms: {sum(v >= 300 for v in x)}')
for r in sorted(E, key=lambda r: -r[-1])[:40]: print('  ', *r)
print('slowest preview after the warm-up in these starts:', max(max(r[9], r[10]) for r in E), 'ms (first games only); slowest warm-up preview', max(max(r[7], r[8]) for r in R))
