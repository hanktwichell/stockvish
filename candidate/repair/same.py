"""same.py OLD NEW REC.txt [STEPS] [bent]: gives two programs the same recorded commands (what the harness wrote to an engine, whole games), with the same seed and a fixed number of steps ($SAL_STEPS, a line both test programs have in `go`), and compares every answer word for word: choice, value, whole policy, steps.
bent: the same turns with a lock that is wrong on purpose: one of our Pokémon on the field may use only one of its moves (the request), while the state says it is under Encore on another, taunted, disabled or locked by its choice item on that one. So the old mending has to work.
SKIP=119,240 (environment): leaves these turns (counted from 1 over the file) out for both programs. Needed after a turn where the answers may differ: both programs draw from one random stream through all games, so one search more or less there shifts every later draw.
Which lock is bent depends on REC as written: give the same path for the same turns. Prints one JSON line: turns, previews, and for each kind of answer of OLD (plain, mended, odd) how many turns there were and how many differ; `where` has the odd turns and the first five that differ."""
import sys, json, subprocess, os, collections, random
OLD, NEW, REC = sys.argv[1:4]; STEPS = next((x for x in sys.argv[4:] if x.isdigit()), '300'); BENT = 'bent' in sys.argv[4:]; rnd = random.Random(REC)
P = [subprocess.Popen([b], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, env={**os.environ, 'SAL_SEED': '11', 'SAL_STEPS': STEPS}) for b in (OLD, NEW)]
def ask(s):
    for p in P: p.stdin.write(s + 'isready\n'); p.stdin.flush()
    out = []
    for p in P:
        l = []
        while True:
            x = p.stdout.readline(); assert x, 'an engine died'
            if x == 'readyok\n': break
            l.append(x)
        out.append(''.join(l))
    return out
KINDS = ['encore', 'taunt', 'disable', 'choice']; name = lambda x: ''.join(c for c in x.lower() if c.isalnum())
def bend(l):
    s = json.loads(l[9:]); o = s.get('options') or []; me = s['side']
    if s.get('request') != 'move': return None
    can = []
    for slot, x in enumerate(o):
        m = [p for p in s['sides'][me]['pokemon'] if p.get('active') == slot]; k = sorted({y.split(' ')[1] for y in x if y.startswith('move ')})
        if m and len(k) > 1 and len(m[0]['moves']) == 4: can.append((slot, m[0], k))
    if not can: return None
    slot, m, k = rnd.choice(can); keep = rnd.choice(k); other = rnd.choice([i for i in range(4) if str(i + 1) != keep]); kind = rnd.choice(KINDS)
    v = [x for x in m.get('volatiles', []) if x.split(':')[0] not in ('encore', 'taunt', 'disable', 'choicelock')]; mv = name(m['moves'][other]); own = name(m['moves'][int(keep) - 1])
    v += {'encore': [f'encore:2:{mv}'], 'taunt': ['taunt:2', f'encore:2:{mv}'], 'disable': [f'disable:2:{own}'], 'choice': [f'choicelock:{mv}']}[kind]
    if kind == 'choice': m['item'] = 'choicescarf'
    m['volatiles'] = v; o[slot] = [y for y in o[slot] if y.startswith(f'move {keep}') and (len(y) == len(f'move {keep}') or y[len(f'move {keep}')] == ' ')]
    return 'position ' + json.dumps(s) + '\n'
turn = 0; SKIP = {int(x) for x in os.environ.get('SKIP', '').split(',') if x}; where = []; n = collections.Counter(); diff = collections.Counter(); first = []; pos = None; kept = ''
for l in open(REC):
    w = l.split(' ', 1)[0].strip()
    if w == 'isready' or w == 'vgc': continue
    if w == 'position':
        pos = bend(l) if BENT else l
        continue
    if w == 'teampreview':
        i = l.rindex('}') + 1; a, b = ask(l[:i] + ' movetime 600000 threads 1\n'); n['preview'] += 1; diff['preview'] += a != b; pos = None; continue
    if w == 'go':
        if pos is None: continue
        turn += 1
        if turn in SKIP: n['left out'] += 1; continue
        g = l.split(' game ', 1); tail = ' game ' + g[1].strip() if len(g) > 1 else ''; a, b = ask(pos + 'go movetime 6000000 threads 1' + tail + '\n'); k = 'odd' if ' odd' in a else 'mended' if ' mended' in a else 'error' if 'info error' in a else 'alone' if 'steps' not in a else 'plain'
        n[k] += 1; diff[k] += a != b
        if k == 'odd' or a != b and len(where) < 5: where.append([turn, k, a != b])
        if a != b and len(first) < 3: first.append([k, a[:300], b[:300]])
        continue
    if w == 'quit' or not w: continue
    if BENT and w == 'oppdid': continue
    a, b = ask(l if l.endswith('\n') else l + '\n'); n[w] += 1; diff[w] += a != b
for p in P: p.stdin.close(); p.wait()
print(json.dumps(dict(rec=os.path.basename(REC), bent=BENT, steps=int(STEPS), n=dict(n), differ={k: v for k, v in diff.items() if v}, where=where, first=first)))
