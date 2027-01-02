"""refused.py UNIT.txz [PAIR|ARM GAME]: what a player had seen when Showdown refused its choices. Without PAIR and GAME it lists the games with a refused choice of ours; with them it prints the game's log up to the turn of the last refusal, every refusal in its place. Only what the player asked was shown. Never the end, never who won: refused.txt is filled in by somebody who doesn't know.
A unit of the final test (play.sh, meet.sh) or of ../match/pairs.sh. `new` and `us` are ours; in a match of a build with itself `old` is ours too."""
import sys, json, tarfile, collections
with tarfile.open(sys.argv[1]) as t:
    u = t.getnames()[0].split('/')[0]; F = json.load(t.extractfile(f'{u}/faults.json'))['games']; m = json.load(t.extractfile(f'{u}/match.json'))
G = [x for x in F if any(y['who'] in ('new', 'us', 'old') and not (y['who'] == 'us' and x.get('arm') != 'cand') for y in x.get('refused', []))]
if len(sys.argv) < 4:
    for x in G: print(m['job'], m['unit'], x['pair'], x['g'], m['sheets'], 'sheets:', '; '.join(f"turn {y['turn']}, {y['who']}: {y['choice']}: {y['why']}" for y in x['refused']))
    print(len(G), 'games'); sys.exit()
x = next(x for x in F if (str(x['pair']), x['g']) == (sys.argv[2], int(sys.argv[3]))); R = collections.defaultdict(list); [R[y['turn']].append(y) for y in x['refused']]; last = max(R); turn = 0
def said():
    for y in R.pop(turn, []): print(f">>> REFUSED in turn {turn}, {y['who']} chose: {y['choice']}   Showdown: {y['why']}")
print(m['job'], m['unit'], 'pair', x['pair'], 'game', x['g'], '|', m['sheets'], 'sheets |', x['p1'], 'is p1, shown as', x['refused'][0]['who'], 'saw it'); said()
me = 'p1' if x['p1'] == x['refused'][0]['who'] else 'p2'; L = []; i = 0      # of a line Showdown says twice, once whole and once as the others see it, only what this player was shown
while i < len(x['log']):
    l = x['log'][i]; w = l.startswith('|split|'); L.append(x['log'][i + (1 if l[7:] == me else 2)] if w else l); i += 3 if w else 1
for l in L:
    if l.startswith('|turn|'):
        turn = int(l.split('|')[2]); print(l); said()
        if turn >= last: break
    elif not l.startswith(('|win|', '|tie', '|t:|', '|uhtml', '|j|', '|inactive')): print(l)
