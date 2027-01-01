// The Garchomp test build (g3) goes back on Stockvish Bot with no limit on games. The owner, Jan 1, in the Garchomp manager's session: "put that early build of garchomp back on stockvish bot. make sure it appears on the elo ladder. as we update garchomp engine, keep replacing the engine playing on the account with the latest version".
//   node g3-again.js [VERSIONS_JSON] [ROUND_JSON]     then ace.sh stockvishbot and guard.sh
const fs=require('fs'),S='/tmp/claude-0/s/101101452924/scratchpad/ladder',vf=process.argv[2]||'/home/user/vgc-engine/ladder/versions.json',rf=process.argv[3]||S+'/ace-stockvishbot.json';
const w=(f,x,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,1)+e);fs.renameSync(f+'.tmp',f)},d=JSON.parse(fs.readFileSync(vf)),r=JSON.parse(fs.readFileSync(rf)),v=d.versions.find(v=>v.version==='garchomp-test');
if(r.version!=='garchomp-test'||v.aces.rounds.length!==1)throw Error('not as expected');
r.per=20000;v.end=null;v.aces.rounds[0].end=null;v.aces.noLimit=true;v.team='one team, no limit on games';v.player=v.player.replace(', empty at the start','');
v.notes='An early test, no numbered version, on Stockvish Bot. It played its first 250 games on Dec 31 (165-85). The owner put it back on Jan 1 with no limit on games, until a newer build takes over. Any fault stops it.';
d.rotation.push({date:new Date().toISOString().slice(0,19)+'Z',takes_effect:'now',change:'The Garchomp test build plays on Stockvish Bot again, as the owner asked, with the same team and no limit on games, until a newer build takes over.'});
w(vf,d,'\n');w(rf,r);console.log('ok');
