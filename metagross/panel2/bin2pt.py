#!/usr/bin/env python3
"""bin2pt.py NET.bin OUT.pt: a network file the engine loads (train/model.py, `Net.save`) back into the PyTorch weights
that `train/train.py --init` starts from. For starting the human-like player or an exploiter from a published network."""
import struct, sys
import numpy as np
import torch

raw = open(sys.argv[1], 'rb').read()
assert raw[:4] == b'MGN1', 'not a Metagross network file'
(n,), at, sd = struct.unpack_from('<I', raw, 4), 8, {}
for _ in range(n):
    (k,) = struct.unpack_from('<I', raw, at); at += 4
    name = raw[at:at + k].decode(); at += k
    (nd,) = struct.unpack_from('<I', raw, at); at += 4
    shape = struct.unpack_from(f'<{nd}I', raw, at); at += 4 * nd
    size = int(np.prod(shape)) if nd else 1
    sd[name] = torch.tensor(np.frombuffer(raw, '<f4', size, at).reshape(shape).copy()); at += 4 * size
assert at == len(raw)
torch.save(sd, sys.argv[2])
print(f"{n} tensors, width {sd['pos'].shape[1]}, {len({k.split('.')[1] for k in sd if k.startswith('layers.')})} layers")
