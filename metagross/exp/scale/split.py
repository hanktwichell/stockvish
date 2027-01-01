#!/usr/bin/env python3
"""split.py IN.rec OUT: records whose choices were searched go whole to OUT.rec, the others without their options to OUT.val (1,744 bytes instead of 5,900)."""
import os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../train'))
from model import REC
VAL = np.dtype([(k, REC.fields[k][0]) for k in ('x', 'g', 'ids', 'z', 'v', 'aux', 'turn')])
if __name__ == '__main__':
    m = np.memmap(sys.argv[1], dtype=REC, mode='r')
    with open(sys.argv[2] + '.rec.new', 'wb') as f, open(sys.argv[2] + '.val', 'wb') as g:
        for i in range(0, len(m), 20000):
            r = np.array(m[i:i + 20000]); on = r['pol'][:, 0] > 0
            r[on].tofile(f); s = r[~on]; o = np.zeros(len(s), VAL)
            for k in VAL.names: o[k] = s[k]
            o.tofile(g)
    os.rename(sys.argv[2] + '.rec.new', sys.argv[2] + '.rec')
