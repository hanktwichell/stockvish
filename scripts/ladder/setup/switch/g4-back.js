// Only after a fault of g4: the first Garchomp test build (g3) plays on Stockvish Bot again. Then: rm STOP-stockvishbot, start ace.sh stockvishbot, tell the Garchomp manager.
//   node g4-back.js [VERSIONS_JSON] [LADDER_DIR]
const fs=require('fs'),S='/tmp/claude-0/s/101101452924/scratchpad/ladder',vf=process.argv[2]||'/home/user/vgc-engine/ladder/versions.json',LD=process.argv[3]||S,rf=LD+'/ace-stockvishbot.json',qf=LD+'/ace-queue.json',now=new Date().toISOString().slice(0,19)+'Z';
const w=(f,x,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,1)+e);fs.renameSync(f+'.tmp',f)},d=JSON.parse(fs.readFileSync(vf)),r=JSON.parse(fs.readFileSync(rf)),q=JSON.parse(fs.readFileSync(qf)),V=k=>d.versions.find(v=>v.version===k),n=V('garchomp-g4'),o=V('garchomp-test');
if(r.version!=='garchomp-g4')throw Error('not as expected');n.end=now;n.aces.rounds.at(-1).end=now;n.notes+=' It was taken off after a fault.';o.end=null;o.aces.rounds.at(-1).end=null;
d.rotation.push({date:now,takes_effect:'now',change:'The first Garchomp test build plays on Stockvish Bot again, after a fault of the second.'});
r.version='garchomp-test';for(const k in r.spec)r.spec[k]=r.spec[k].replace('/garchomp-g4/g4/engine/data','/garchomp-test/g3/engine/data').replace('/garchomp-g4/engine.sh','/garchomp-test/engine.sh');q.stockvishbot.version='garchomp-test';w(vf,d,'\n');w(rf,r);w(qf,q);console.log('ok');
