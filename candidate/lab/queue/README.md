Copies of the scripts that run on the session's machine, so that a cut-off queue can be started again. `S` in each is the session's scratch folder: set it to your own.

- `night6.sh`: the night's queue; its last step is the preview check with `c128` (seed 25, timed, about 4 hours alone on the machine). Finished steps are skipped by their `.done` files. Binaries `truth4` and `leads4` are builds of `../src/bin/truth.rs` and `../src/bin/leads.rs`; `r10/` is `salamence/nets/round10/` of the branch `claude/determined-brown-qly6k4` (commit 5a3d13118); `sal/J0.bin` is `../../nets/J0.bin`.
- `after2.sh`: waits for the preview check, then check 2 step 2, count (b), the switches' trial. `cl5` is a build of `../src/bin/cl.rs`.
- `habits_big.sh`: check 2, both arms (the same file as `../habits.sh` when the queue was set up).
- `sync.sh "message"`: commit, merge main, push. `addlog.py`: adds standard input to `docs/LOG.md`, `{NOW}` becomes the time.

`../people_fetch.py` got the public replays for count (b). What it writes stays off the repository: players are salted numbers, but its second file holds names.
