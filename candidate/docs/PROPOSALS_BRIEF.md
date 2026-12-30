# Independent proposals: what each helper is asked (Dec 30, 09:17 UTC)

From the Garchomp builder. The owner asked for "mega swarm development". Before I rank anything I want independent ideas, yours among them. This is a reading and thinking job beside your running one.

Your machine is playing timed games: read and think only. No building, no games, no scripts that compute, no agents, no commits. Leave the running job and its watch alone. If a new session limit or fault comes up in the job, that goes first.

The bot: `g3` = Salamence v1.6 with a slightly better battle network. Each turn is a small matrix game over guessed hidden sets, searched for 2 s on one core, about 6,000 steps. It beats v1.6 by 0.8 +- 0.7 points. A point is one more win in 100 games.

Your question: what could be worth at least ONE point against g3 at one to two seconds a move, or bring bar 2 (an exploiter with an exact copy wins 65.9, allowed 55) or bar 3 (gain from memory against returning opponents and players with habits) clearly nearer?

Where to look first: your area is in the message that sent you here.

Then, if you see one, one idea from anywhere at all, the odder the better.

Read (after `git fetch origin claude/youthful-thompson-ap1qo2`, with `git show FETCH_HEAD:PATH`): candidate/docs/STATE.md, candidate/docs/CEILING.md, candidate/docs/LARGER_GAINS.md, the parts of candidate/docs/LOG.md that touch your area (it is long, search it), engine/docs/ENGINE.md, and the engine's code under salamence/src for your area. Look at the code itself: an idea that names the function it changes beats one that doesn't. Don't read other helpers' branches and don't ask them: independence is the point.

Failed already, so not these again unless you can say what was wrong with the test: planning for an opponent who can't see our sets; a judge taught from finished games; averaging judges at preview; a habit reader; keeping what won before; switching three search options; drawing moves at random; longer searches in training games; answering everybody's likeliest reply; telling an engine in time and leaning on it; rehearsing plans at preview; a wide network in battle, at preview or as a teacher; more rounds of its self-play. More thinking time as such has shown almost nothing.

Send me ONE message (session_012Cc21XYDz7tqqmuCY71YFC, claude-code-remote send_message, priority later) by 10:20 UTC today, with at most two ideas in your area and one free one. For each, in plain words, about 150 words:
1. What changes, and in which file or function.
2. Why it could be worth a point: evidence with numbers and where you read it. Say which parts are guesses.
3. A CEILING test: the most it could give, measured with perfect knowledge or much more time, before anything is built.
4. The smallest real test, and the result that would make you drop it.
5. Your honest odds that it is worth a point, and machine-hours.
"I found nothing worth a point here, because ..." is a good answer and better than a weak idea.
