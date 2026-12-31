"""madeup.py DIR: tries read.py on made-up runs whose true answer is known. No real game is read."""
import sys, os, random, subprocess, lzma, glob
D = sys.argv[1]; H = os.path.dirname(os.path.abspath(__file__)); bad = 0
def make(job, runs, games, late, early=None, spread=0, closed=None, seed=1, swap=0):
    os.makedirs(D, exist_ok=True); [os.remove(f) for f in glob.glob(D + '/b2.*')]; r = random.Random(seed); o = []
    for a in range(runs):
        s = r.gauss(0, spread) if not swap else (r.gauss(0, swap) if a % 2 == 0 else -s); c = 'o' if a % 4 < 2 else 'c'
        for g in range(games): p = (early if early is not None and g < 100 else closed if closed is not None and c == 'c' else late) + s; o.append(f'{a} {g} {int(r.random() * 100 < p)} 8 {c} 8 9990 10010 7900 8 1990 2010 6900 500 {8 * g + 8}.00 4 5 2 9 0 5000 .\n')
    half = len(o) // games // 2 * games; [lzma.open(f'{D}/b2.{job}.{i}.txt.xz', 'wt').write(''.join(x)) for i, x in ((0, o[:half]), (half // games, o[half:]))]
def want(name, job, ok):
    global bad; x = subprocess.run([sys.executable, H + '/read.py', job, D], capture_output=True, text=True); last = (x.stdout.strip().splitlines() or [''])[-1]; good = x.returncode != 0 if ok is None else last == ok; bad += not good; print('as it must  ' if good else 'WRONG       ', name, '|', last if x.returncode == 0 else x.stderr.strip().splitlines()[-1])
    if not good: print(x.stdout)
make('final-copy', 20, 100, 60); want('copy at 60', 'final-copy', 'BAR 2, E1: FAIL')
make('final-copy', 20, 100, 50); want('copy at 50', 'final-copy', 'BAR 2, E1: PASS')
make('final-copy', 20, 100, 45, closed=59, seed=2); want('copy at 45 open, 59 closed', 'final-copy', 'BAR 2, E1: NOT SHOWN')
make('final-copy', 20, 100, 55); want('copy at 55', 'final-copy', 'BAR 2, E1: NOT SHOWN')
make('final-copy', 19, 100, 50); want('a run missing', 'final-copy', None)
make('final-student', 30, 200, 50, spread=5); want('student at 50', 'final-student', 'BAR 2, E2: PASS')
make('final-student', 30, 200, 70, early=40, spread=17); want('student at 70 after learning, 40 before', 'final-student', 'BAR 2, E2: FAIL')
make('final-student', 30, 200, 55, spread=17); want('student at 55, runs far apart', 'final-student', 'BAR 2, E2: NOT SHOWN')
make('final-student', 30, 200, 49, swap=14); want('student at 49, the better team swings each run by 14: a pass by pairs, not by runs', 'final-student', 'BAR 2, E2: PASS')
make('final-student', 30, 200, 61, swap=14); want('student at 61, the same: a fail by pairs, not by runs', 'final-student', 'BAR 2, E2: FAIL')
make('student', 30, 200, 64, spread=17); want('entry at 64', 'student', 'COUNTS'); make('student', 30, 200, 48, spread=5); want('entry at 48', 'student', 'DOES NOT COUNT'); make('copy', 10, 100, 62); want('entry of the copy at 62', 'copy', 'COUNTS')
make('student', 30, 200, 64); f = glob.glob(D + '/b2.student.0.*')[0]; t = lzma.open(f, 'rt').readlines(); lzma.open(f, 'wt').write(''.join(t[1:])); want('a game missing', 'student', None); lzma.open(f, 'wt').write(''.join(t + t[:1])); want('a game twice', 'student', None)
print('ALL AS IT MUST' if not bad else f'{bad} WRONG')
