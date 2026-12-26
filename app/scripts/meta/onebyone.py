"""Runs the frozen blind.py as it is, with one worker at a time instead of four (memory), saying only which event is done."""
import sys, os, runpy, multiprocessing
sys.path.insert(0, os.getcwd()); real = multiprocessing.get_context
class One:
    def __init__(s, n): pass
    def __enter__(s): return s
    def __exit__(s, *a): pass
    def map(s, f, todo, chunk):
        out = []
        for k in todo:
            with real('fork').Pool(1) as p: out.append(p.apply(f, (k,)))
            print('done', len(out), 'of', len(todo), flush=True)
        return out
class Ctx: Pool = One
multiprocessing.get_context = lambda m=None: Ctx
sys.argv = ['blind.py'] + sys.argv[1:]; runpy.run_path('blind.py', run_name='__main__')
