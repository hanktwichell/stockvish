"""fetch.py DIR WANT_P BO3.json WANT_B: public replays of the ladder's sets of three, one request at a time with a pause. P: people against people, newest first, only sets with two or more games listed, until WANT_P replays. B: people
against our bots: one replay a match of BO3.json for the sheets. Kept per replay: set, game number, time, players as salted numbers, their ratings, both sheets, what each side brought (leads first) as places in its six, the winner.
Names, chat and logs are dropped before anything is written. Stops for good at the first refusal (403, 429, 5xx). Resumable."""
import sys, os, json, time, re, hashlib, urllib.request, urllib.error, collections
D, WP, BO3, WB = sys.argv[1], int(sys.argv[2]), sys.argv[3], int(sys.argv[4]); F = 'gen9championsvgc2026regmdbo3'; U = 'https://replay.pokemonshowdown.com/'; PAUSE = .3
if not os.path.exists(D + '/salt'): open(D + '/salt', 'w').write(os.urandom(16).hex())
salt = open(D + '/salt').read(); n0 = [0]
def num(name): return hashlib.sha256((salt + re.sub('[^a-z0-9]', '', name.lower())).encode()).hexdigest()[:10]
def get(u):
    for k in range(3):
        try:
            time.sleep(PAUSE); n0[0] += 1
            return json.loads(urllib.request.urlopen(urllib.request.Request(U + u, headers={'User-Agent': 'Mozilla/5.0 (compatible; replay-reader)'}), timeout=60).read().decode('utf-8'))
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            print('STOP: the server answers', e.code, flush=True); sys.exit(1)
        except Exception as e:
            err = type(e).__name__; time.sleep(10 * (k + 1))
    print('STOP: three failures in a row', err, flush=True); sys.exit(1)
def bot(p): p = p.lower(); return 'bot' in p or 'stockvish' in re.sub('[^a-z0-9]', '', p)
def read(rep):
    L = rep['log'].split('\n'); six, brought, name, rate, sheet, order = {'p1': [], 'p2': []}, {'p1': [], 'p2': []}, {}, {}, {}, None; m = re.search(r'Game (\d)</strong> of <a href="/(game-bestof3-[a-z0-9]+-\d+)', rep['log'])
    win, turn, tie = None, 0, False
    def place(s, sp):
        for i, x in enumerate(six[s]):
            if x == sp or (x.endswith('-*') and sp.startswith(x[:-2])): return i
        b = sp.split('-')[0]; c = [i for i, x in enumerate(six[s]) if x.split('-')[0] == b]; return c[0] if len(c) == 1 else None
    for l in L:
        p = l.split('|')
        if len(p) < 3: continue
        if p[1] == 'player' and p[3]: name[p[2]] = p[3]; rate[p[2]] = int(p[5]) if len(p) > 5 and p[5].isdigit() else None
        elif p[1] == 'poke': six[p[2]].append(p[3].split(',')[0])
        elif p[1] == 'showteam': sheet[p[2]] = '|'.join(p[3:])
        elif p[1] in ('switch', 'drag', 'replace'):
            s = p[2][:2]; i = place(s, p[3].split(',')[0])
            if i is None: return None
            if i not in brought[s]: brought[s].append(i)
        elif p[1] == 'turn': turn = int(p[2])
        elif p[1] == 'win': win = [s for s in name if name[s] == p[2]]
        elif p[1] == 'tie': tie = True
    if not m or not (win or tie) or len(name) < 2 or any(len(b) < 2 for b in brought.values()): return None
    return dict(id=rep['id'], t=rep['uploadtime'], set=m[2], game=int(m[1]), who=[num(name[s]) for s in ('p1', 'p2')], bot=[bot(name[s]) for s in ('p1', 'p2')], rate=[rate[s] for s in ('p1', 'p2')], six=[six['p1'], six['p2']],
                sheet=[sheet.get('p1'), sheet.get('p2')], brought=[brought['p1'], brought['p2']], turns=turn, win=None if tie else ('p1', 'p2').index(win[0]))
def have(f): return {json.loads(l)['id'] for l in open(f)} if os.path.exists(f) else set()
# P: the list first
lf = D + '/list.json'
if not os.path.exists(lf):
    seen, pairs, before, pages, listed, ours = set(), collections.defaultdict(list), None, 0, 0, 0
    while True:
        r = get(f'search.json?format={F}' + (f'&before={before}' if before else '')); pages += 1
        for x in r[:50] if len(r) > 50 else r:
            if x['id'] in seen: continue
            seen.add(x['id']); listed += 1
            if x.get('private'): continue
            if any(bot(p) for p in x['players']): ours += 1; continue
            pairs[tuple(sorted(num(p) for p in x['players']))].append((x['uploadtime'], x['id']))
        good = []
        for v in pairs.values():
            v.sort(); g = [v[0]]
            for a in v[1:] + [(1e18, '')]:
                if a[0] - g[-1][0] > 5400:
                    if len(g) > 1: good += g
                    g = []
                g.append(a)
        if pages % 20 == 0: print(time.strftime('%H:%M:%S', time.gmtime()), pages, 'pages', listed, 'listed', ours, 'with a bot', len(good), 'in sets', flush=True)
        if len(good) >= WP or len(r) < 51 or pages >= 1500: break
        before = r[49]['uploadtime']
    good.sort(reverse=True); json.dump([i for _, i in good], open(lf, 'w')); print('list:', pages, 'pages,', listed, 'listed,', ours, 'with a bot,', len(good), 'to fetch', flush=True)
todo, f = json.load(open(lf)), D + '/p.jsonl'; done = have(f) | set(open(D + '/skip').read().split() if os.path.exists(D + '/skip') else [])
def run(ids, f, add=None):
    out, sk, k = open(f, 'a'), open(D + '/skip', 'a'), 0
    for i in ids:
        if i in done: continue
        rep = get(i + '.json'); x = read(rep) if rep and not rep.get('private') else None; k += 1
        if x is None: sk.write(i + '\n'); sk.flush(); continue
        if add: x.update(add[i])
        out.write(json.dumps(x) + '\n'); out.flush()
        if k % 500 == 0: print(time.strftime('%H:%M:%S', time.gmtime()), k, 'fetched for', os.path.basename(f), flush=True)
run(todo, f)
# B
M = [x for x in json.load(open(BO3))['matches'] if not x['oppBot'] and len(x['games']) > 1 and x['games'][0]['replay']][:WB]; add = {}
for x in M: add[x['games'][0]['replay'].rsplit('/', 1)[1]] = dict(opp=x['opp'], games=[dict(result=g['result'], our=g['ourBrought'], opp=g['oppBrought']) for g in x['games']], version=x['version'])
done |= have(D + '/b.jsonl'); run(list(add), D + '/b.jsonl', add); print('done', n0[0], 'requests', time.strftime('%H:%M:%S', time.gmtime()), flush=True)
