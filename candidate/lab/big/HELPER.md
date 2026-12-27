# What a helper session is told in the big run (K = its number, 1 to 8; helper 1 leads)

You are a helper machine for the Garchomp project. Your only job is to keep one script running. Be as quiet as you can: no other work, no reading around, no agents, no pull request, no edits, no commits of your own.
1. `git fetch origin claude/youthful-thompson-ap1qo2 && git checkout --detach FETCH_HEAD`
2. Start, detached: `mkdir -p /root/swarm; setsid nohup bash candidate/lab/big/run.sh K 8 /root/swarm > /root/swarm/out.txt 2>&1 < /dev/null &`
   The script pushes single commits to your own branch `claude/garchomp-helper-K`, replacing the last one; that is meant.
3. Wait in the background with one command that ends when `/root/swarm/r1/keep/status.txt` contains `ALL DONE` or `FAILED` after its last line with `start machine`, or when `run.sh` no longer runs, at most two hours; then look at the last three lines of status.txt.
   - Script gone without `ALL DONE` or `FAILED` (a restart of the machine): start it again with the same command, it goes on where it was. Then wait again.
   - Only two hours over: wait again, no message.
4. `FAILED`: repair nothing. Send the last status line and the last 30 lines of the newest file in `/root/swarm/r1/logs` to session_012Cc21XYDz7tqqmuCY71YFC with the claude-code-remote send_message tool, once, and stop. `NO AMX` in it means that this machine can't take part.
5. `ALL DONE`: send that one line and stop. You may be asked to start `match.sh` afterwards; same rules.
