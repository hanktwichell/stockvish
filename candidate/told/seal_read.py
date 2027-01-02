"""seal_read.py DIR: the sealing test in its second form, read once: seal2.K.txt of helpers 1, 3, 4, 5, 7 (WHO.md, last section; the manager, Jan 2, 11:48). seal_read.py DIR gather fetches them from the branches, unopened."""
import sys, re, os, subprocess
D = sys.argv[1]; K = {1: 0, 3: 90, 4: 180, 5: 270, 7: 360}; PROG = {1: 'e86c0c89', 3: '5b0040e4', 4: 'e86c0c89', 5: 'e86c0c89', 7: 'e86c0c89'}
if sys.argv[2:] == ['gather']:
    os.makedirs(D, exist_ok=True)
    for k in K:
        b = f'claude/garchomp-helper-{k}'; subprocess.run(['git', 'fetch', '-q', 'origin', b], check=True, capture_output=True); c = subprocess.run(['git', 'rev-parse', 'FETCH_HEAD'], capture_output=True, text=True).stdout.strip()
        for n in [f'seal2.{k}.txt'] + ([f'seal1.{k}.txt'] if k == 7 else []):
            r = subprocess.run(['git', 'show', f'{c}:swarm/{n}'], capture_output=True); print(n, c[:10], 'there' if r.returncode == 0 else 'NOT THERE'); r.returncode or open(f'{D}/{n}', 'wb').write(r.stdout)
    sys.exit()
ok = True; first = again = games = sealed = 0; slow = [0, 0]
for k, f in K.items():
    L = open(f'{D}/seal2.{k}.txt').read().strip().split('\n'); why = []; G = [l for l in L if ' games, ' in l and l.startswith('cts ')]; n = lambda w: sum(int(x) for l in G for x in re.findall(w + r' (\d+)', l))
    if len(L) != 4 or len(G) != 2 or sum(int(l.split()[1]) for l in G) != 90: why.append('not 90 games')
    if not (f'g4, program {PROG[k]}, harness c15b6b64, games {K[k]} to {K[k] + 89}, WRONG=1' in L[0]): why.append('another program, harness or games')
    if not L[-1].startswith('SEAL HOLDS |'): why.append('the script does not say SEAL HOLDS')
    for w in ('the same again', 'other', 'fallbacks', 'illegal', 'rejected', 'crashes', 'timeouts'):
        if n(w): why.append(f'{w} {n(w)}')
    if n('refused first') == 0: why.append('no first refusal')
    m = [max([int(x) for l in G for x in re.findall(w + r' (\d+)', l)] or [10 ** 6]) for w in ('slowest answer', 'preview')]
    if m[0] > 3000 or m[1] > 8000: why.append(f'slow {m}')
    first += n('refused first'); again += n('the same again'); games += sum(int(l.split()[1]) for l in G); sealed += sum(int(x) for l in G for x in re.findall(r', (\d+) with a seal', l)); slow = [max(a, b) for a, b in zip(slow, m)]; ok &= not why
    print(f'helper {k}:', 'holds' if not why else 'FAILS: ' + ', '.join(why), f"| first refusals {n('refused first')}, again {n('the same again')}, trap {n('trap')}")
if first < 100: ok = False; print('fewer than 100 first refusals: no pass')
print(f'{games} games, {sealed} decisions under a seal, first refusals {first}, the same again {again}, slowest move {slow[0]} ms, preview {slow[1]} ms'); print('THE SEALING TEST HOLDS' if ok else 'THE SEALING TEST FAILS: the strength test is played without the repair')
