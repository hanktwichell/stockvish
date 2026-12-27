# What a helper session is told (ROLE = together | apart)

You are a helper machine for the Garchomp project. Your only job is to keep one script running. Be as quiet as you can: no other work, no reading around, no agents, no pull request, no edits, no commits of your own.
1. `git fetch origin claude/youthful-thompson-ap1qo2 && git checkout --detach FETCH_HEAD`
2. Start, detached: `mkdir -p /root/swarm; setsid nohup bash candidate/lab/swarm/test.sh ROLE /root/swarm MYBRANCH OTHERBRANCH > /root/swarm/out.txt 2>&1 < /dev/null &`
   The script pushes single commits to MYBRANCH, your own branch, replacing the last one; that is meant.
3. Wait in the background with one command that ends when `/root/swarm/keep/status.txt` contains `ALL DONE`, `FAILED`, `NOT THE SAME PLAY`, or when `test.sh` no longer runs, at most two hours; when it ends, look at the last three lines of status.txt. If the script was stopped by a restart, start it again with the same command: it skips what is finished. Then wait again.
4. If a step FAILED or play is NOT THE SAME, don't repair anything: send the last 30 lines of the log to session_012Cc21XYDz7tqqmuCY71YFC with the claude-code-remote send_message tool, once, and stop. After `ALL DONE` send that one line and stop.
