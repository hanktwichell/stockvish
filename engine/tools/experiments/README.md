# Experiments kept as patches
Changes tried on the engine that aren't in it. Each applies to the commit named here (`git apply FILE`); results are in `docs/ENGINE.md`.

- `salamence_value.patch` (on aea586db0 or later): Dragonite's program with Salamence's network as its win chance. Build `salamence/`'s `d19`; `w=FILE.bin` in the spec
  loads the network, `$D19_MIX=FILE.json` averages it with one of Dragonite's own.
