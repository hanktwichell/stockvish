#!/usr/bin/env python3
"""rounded.py NET.bin: what the batch way (8-bit whole numbers without tiles) costs: loss of the result on the last 2% of round 1's whole records, by the exact way and by the batch way. $NETCHECK: the program."""
import glob, os, subprocess, sys
import numpy as np
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(here, '../../train'))
from model import REC
z, v = [], []
for f in sorted(glob.glob('data/scale/g1-??.rec')):
    q = np.memmap(f, dtype=REC, mode='r'); q = np.array(q[int(len(q) * 0.98):]); q.tofile('data/scale/tail.tmp')
    out = subprocess.run([os.environ['NETCHECK'], sys.argv[1], 'data/scale/tail.tmp', str(len(q))], capture_output=True, text=True, check=True, env={**os.environ, 'MG_NOTILES': '1'}).stdout.splitlines()
    z.append(q['z']); v.append([[float(x) for x in l.split(' ', 2)[:2]] for l in out])
os.remove('data/scale/tail.tmp'); z = np.concatenate(z)[:, None]; v = np.clip(np.concatenate(v), 1e-6, 1 - 1e-6); l = -(z * np.log(v) + (1 - z) * np.log(1 - v)); d = v[:, 1] - v[:, 0]
print(f'{len(z)} positions: loss exact {l[:, 0].mean():.5f}, batch {l[:, 1].mean():.5f}, difference {(l[:, 1] - l[:, 0]).mean():+.5f}; win chance differs by {abs(d).mean():.4f} on average, {abs(d).max():.3f} at most')
