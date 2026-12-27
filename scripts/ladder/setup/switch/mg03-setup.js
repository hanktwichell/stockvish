// Metagross v0.3 (memory of returning opponents, the Commander fix) takes over from v0.2 on the normal ladder; best of three stays on v0.2. The owner, Dec 27, in the integrator's session: "yes to both questions btw", "all 3".
//   node mg03-setup.js [VERSIONS_JSON] [LADDER_DIR]     then ace-next.js
const fs=require('fs'),[,,VF,LD]=process.argv,S=LD||__dirname,vf=VF||'/home/user/vgc-engine/ladder/versions.json',qf=S+'/ace-queue.json';
const w=(f,x,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,1)+e);fs.renameSync(f+'.tmp',f)},d=JSON.parse(fs.readFileSync(vf)),i=d.versions.findIndex(v=>v.version==='metagross-0.2'),o=d.versions[i],q=JSON.parse(fs.readFileSync(qf)),Q=q.stockvishmetagross;
if(Q.next||Q.version!=='metagross-0.2'||d.versions.some(v=>v.version==='metagross-0.3'))throw Error('not as expected');
const NOTES='Took over from v0.2 on the normal ladder on Dec 27, as the owner asked; best of three stays on v0.2. Its memory started empty and holds only its own games.';
d.versions.splice(i+1,0,{version:'metagross-0.3',kind:'metagross',label:'Stockvish Metagross v0.3',start:null,end:null,accounts:['StockvishMetagross'],engine:'54f7c92',
 player:'v0.2 with a memory of opponents: against a player who returns with the same team it expects the leads and Pokémon they brought before, counts the items, abilities and moves it saw as known, and prefers plans that worked',
 team:'normal ladder: one team at a time, 250 games each',settings:'Reg M-D only, up to 5 games at a time, open team sheets declined, battle timer on, each move sent 1-3 s after the request, sooner when it is obvious; team preview takes about 8 s',
 evidence:'Showdown matches with closed sheets at 2 s a move, against returning teams, memory on compared with memory off: +7.1 points of win rate against Tyranitar v1.8 (95% range +1.7 to +12.4, 233 pairs) and +1.1 against Dragonite v1.8 (-4.4 to +6.7, 263 pairs). Not played against v0.2 directly.',notes:NOTES});
o.notes+=' It had only begun its round with Mega Raichu-Y and Mega Staraptor when v0.3 took over the normal ladder; best of three stays with it.';
const g=f=>{const x=Q.queue.find(x=>x.file===f);if(!x)throw Error('queue '+f);return {...x}};
Q.next={version:'metagross-0.3',from:'Metagross v0.3 takes over from v0.2, as the owner asked. ',notes:NOTES,queue:[{...g('team-00.txt'),why:'v0.2 went 147-103 with this team, so the two versions can be compared'},{...g('x-team-a-fake-out.txt'),why:'v0.2 went 134-116 with it'},g('team-08.txt'),g('team-01.txt'),g('team-09.txt')]};
w(vf,d,'\n');w(qf,q);console.log('ok');
