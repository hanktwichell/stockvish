// The second Garchomp test build (g4, 82bcfb8d6) takes over from the first (g3) on Stockvish Bot. The owner, Jan 1, in the Garchomp manager's session: "as we update garchomp engine, keep replacing the engine playing on the account with the latest version".
//   node g4-setup.js [VERSIONS_JSON] [LADDER_DIR]     after a fault, back to g3: node g4-back.js
const fs=require('fs'),S='/tmp/claude-0/s/101101452924/scratchpad/ladder',vf=process.argv[2]||'/home/user/vgc-engine/ladder/versions.json',LD=process.argv[3]||S,rf=LD+'/ace-stockvishbot.json',qf=LD+'/ace-queue.json',now=new Date().toISOString().slice(0,19)+'Z';
const w=(f,x,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,1)+e);fs.renameSync(f+'.tmp',f)},d=JSON.parse(fs.readFileSync(vf)),r=JSON.parse(fs.readFileSync(rf)),q=JSON.parse(fs.readFileSync(qf)),i=d.versions.findIndex(v=>v.version==='garchomp-test'),o=d.versions[i];
if(r.version!=='garchomp-test'||d.versions.some(v=>v.version==='garchomp-g4'))throw Error('not as expected');
o.end=now;o.aces.rounds.at(-1).end=now;o.notes='An early test, no numbered version, on Stockvish Bot: 250 games on Dec 31 (165-85), and a few more on Jan 1 until the second test build took over.';
const round={arm:'ace1',team:o.aces.rounds[0].team,style:'its own',start:now,end:null,why:'The first test build played the same team here'};
d.versions.splice(i+1,0,{version:'garchomp-g4',kind:'garchomp',spec:o.spec.replace('path=garchomp-test','path=garchomp-g4'),label:'Garchomp test build 2',start:now,end:null,accounts:['Stockvish Bot'],engine:'82bcfb8',
 player:'the first test build with repairs: its search no longer forgets some effects between turns, such as Leech Seed, binding moves and Destiny Bond',team:'one team, no limit on games',settings:o.settings,
 evidence:'No gain over the first test build shown: 50.3 ± 0.7% of 16,000 simulated games. 600 games against itself on Showdown without a fault.',
 notes:'The same engine with repairs, no numbered version. It plays on Stockvish Bot, as the owner asked, until a newer build takes over, and keeps the first build’s memory of opponents. Any fault stops it.',
 aces:{account:'Stockvish Bot',guest:true,per:250,noLimit:true,rounds:[round]}});
d.rotation.push({date:now,takes_effect:'now',change:'The second Garchomp test build takes over from the first on Stockvish Bot, as the owner asked: the same team, no limit on games.'});
r.version='garchomp-g4';for(const k in r.spec)r.spec[k]=r.spec[k].replace('/garchomp-test/g3/engine/data','/garchomp-g4/g4/engine/data').replace('path='+S+'/garchomp-test/engine.sh','path='+S+'/garchomp-g4/engine.sh');
q.stockvishbot.version='garchomp-g4';delete q.stockvishbot.next;w(vf,d,'\n');w(rf,r);w(qf,q);console.log('ok');
