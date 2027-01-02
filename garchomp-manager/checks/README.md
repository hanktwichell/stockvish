# The manager's checking programs
Small programs I use to recount the builder's results from raw files. Kept here so that a new session can go on. Run Python with `python3 -I`, raw files in a new folder of their own. Paths inside the older ones may have to be changed.

- `chk.sh STAGE SINCE`: the two-hour check (builder's commits, every machine's status, spare files, ladder and Elo). Example: `bash garchomp-manager/checks/chk.sh switcher2 2027-01-01T18:00:00Z`. It opens no score.
- `snap.sh`: the ladder and Elo part alone.
- `strec_seen.py DIR STAGE FIRSTGAME`: recounts a strangers' stage, learner (`seen`) less `twin`, paired. For `switcher2`: `strec_seen.py DIR switcher2 3` (games 4 to 20 count, numbered from 0). Rule: lower 95% end at least -1, one look.
- `c2x.py DIR`: `copy2` by stretches of games (description only).
- `gainrec.py`, `myjudge.py`, `rep1.py`, `bo3r.py`, `cg_h.py`, `cp_r.py`: recounts of closed tests, kept as the record of how they were checked.

**How `switcher2` is recounted:** take all ten parts (`candidate/tracks/1/raw/strangers/switcher2.K.{seen,twin}.txt.xz`) from the one commit on track 1's branch that the builder names; unpack them; compare with the machines' own files (helpers: `swarm/`; parts 0 and 9: tracks 1 and 6); run the program; compare the spare files (`candidate/tracks/N/raw/spare/switcher2.FIRST-END.ARM.txt.xz`, runs FIRST to END-1) byte for byte with the same runs of the ten parts.
- `fake_real.py DIR CASE`: made-up results for the builder's `read_real.py` (cases: none, foe, gapedge, gapin, back, deadclock, voidgame) and my own sum beside it. Works with the form of `9d062907fe`, which wants a clock record.
- `fake_decide.py DIR CASE`: the same for the deciding match's `read_decide.py` (cases: none, null, thin, foe, foeonly, died, killed, missing, swap).
- `odds_decide.py DIR`: my own sum of the gain in odds from those files (the line "FOR THE BUILD").
- `real_recount.py DIR`: my own recount of the reader's real test (DIR = `candidate/results/phase1/real` at the builder's `09d78fa389`): +4.625 ± 2.892.
- `fool_recount.py DIR STAGE`: my own count of a test against fooling (written before its files were there; same numbers as the builder's `fool.py` on made-up games).
- `pairs_recount.py DIR JOB UNITS [LEVEL]`: my own count of a match of `pairs.sh` by pairs, for `second1` (0.95) and the strength test (0.99); written before the score and tried on made-up winners.
