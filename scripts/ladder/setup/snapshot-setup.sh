#!/usr/bin/env bash
# snapshot-setup.sh   copies what the ladder runs on (queues, rounds, team files, client changes, launch scripts) into scripts/ladder/setup, so that a new machine can be set up from the repository.
# Named files only: no login details, opponent memories or raw games. publish-now.sh runs it before each save.
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; D=/home/user/vgc-engine/scripts/ladder/setup
mkdir -p $D/bo3 $D/teamfiles $D/patches $D/engines $D/switch
cp $S/ace-queue.json $S/grid.json $S/ace-stockvish{dragonite,tyranitar,salamence,metagross,bot}.json $D/
cp $S/bo3/stockvish{dragonite,tyranitar,salamence,metagross}.json $D/bo3/
cp $S/ditto/current.json $D/ditto-current.json
cp $S/start-all.sh $D/ 2>/dev/null; cp $S/vishy.json $S/vishy.sh $S/vishy-setup.js $D/
cp $S/sxs.json $S/sxs.sh $S/sxs-setup.js $D/ 2>/dev/null
cp $S/teamfiles/*.txt $D/teamfiles/
cp $S/{grid-next,shared-links,arms}.js $S/{fix-mem-loop,shared-mem-loop,crashwatch,snapshot-setup}.sh $D/ 2>/dev/null
cp $S/g3-setup.js $S/g3-again.js $S/g4-setup.js $S/g4-back.js $S/g4-switch.sh $S/garchomp-test/guard.sh $S/garchomp-test/log-times.py $S/{t111,t112,t113,t114,mg03,mg04,mg05,mg051,mg06,sal14}-{setup.js,switch.sh} $S/d11{2,3,41,5,6,7}-setup.js $S/both-setup.js $S/sal16-setup.js $S/sal16-bo3-setup.js $S/sal17-setup.js $S/sal17-switch.sh $S/sal18-setup.js $S/sal17-bo3-setup.js $S/sal17-bo3-switch.sh $S/sal18-bo3-setup.js $S/sal18-bo3-switch.sh $S/ace-next.js $S/ditto12-switch.sh $S/singles12-switch.sh $S/singles13-switch.sh $S/singles14-switch.sh $S/singles15-switch.sh $S/singles16-switch.sh $S/singles17-switch.sh $S/singles171-switch.sh $S/singles172-switch.sh $S/sal12-bo3.sh $S/d19s-bo3-{setup.js,switch.sh} $S/d113-bo3-{setup.js,switch.sh} $S/d1141-bo3-{setup.js,switch.sh} $S/d116-bo3-{setup.js,switch.sh} $D/switch/ 2>/dev/null
for e in salamence-v1.2 salamence-v1.3 salamence-v1.4 salamence-v1.5 salamence-v1.6 salamence-v1.7 salamence-v1.8 metagross-v0.2 metagross-v0.3 metagross-v0.4 metagross-v0.5 metagross-v0.5.1 metagross-v0.6; do cp $S/$e/engine.sh $D/engines/$e.sh; done
cp $S/garchomp-test/engine.sh $D/engines/garchomp-test.sh; cp $S/garchomp-g4/engine.sh $D/engines/garchomp-g4.sh; cp $S/metagross-v0.2/engine-ots.sh $D/engines/metagross-v0.2-ots.sh
cp $S/salamence-v1.4/mover.sh $D/engines/salamence-v1.4-mover.sh; cp $S/mover-1.6look/mover.sh $D/engines/dragonite-v1.14.1-mover.sh; cp $S/mover-1.6look-time/mover.sh $D/engines/dragonite-v1.15-mover.sh; cp $S/mover-1.7time/mover.sh $D/engines/dragonite-v1.16-mover.sh; cp $S/v11{2,3,41,5,6,7}.json $S/v113-bo3.json $S/v1141-bo3.json $S/v116-bo3.json $D/
for v in v1.5 v1.7 v1.8 ditto/ditto-v1.1 ditto/ditto-singles-0.1 ditto/ditto-singles-1.1 ditto/ditto-singles-1.2 ditto/ditto-singles-1.3 ditto/ditto-singles-1.4 ditto/ditto-singles-1.5 ditto/ditto-singles-1.6 ditto/ditto-singles-1.7 ditto/ditto-singles-1.7.1 ditto/ditto-singles-1.7.2; do
  git -C $S/$v diff -- engine/harness > $D/patches/$(basename $v).patch.tmp && mv $D/patches/$(basename $v).patch.tmp $D/patches/$(basename $v).patch; done
exit 0
