// Metagross v0.5 (a new network, no preview lean) takes over from v0.4 on the normal ladder; best of three stays on v0.2. The owner: a new version replaces the old one without asking each time.
//   node mg05-setup.js [VERSIONS_JSON] [LADDER_DIR]     then ace-next.js
const fs=require('fs'),[,,VF,LD]=process.argv,S=LD||__dirname,vf=VF||'/home/user/vgc-engine/ladder/versions.json',qf=S+'/ace-queue.json';
const w=(f,x,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,1)+e);fs.renameSync(f+'.tmp',f)},d=JSON.parse(fs.readFileSync(vf)),i=d.versions.findIndex(v=>v.version==='metagross-0.4'),o=d.versions[i],q=JSON.parse(fs.readFileSync(qf)),Q=q.stockvishmetagross;
if(Q.next||Q.version!=='metagross-0.4'||d.versions.some(v=>v.version==='metagross-0.5'))throw Error('not as expected');
const NOTES='Took over from v0.4 on the normal ladder on Jan 1; best of three stays on v0.2, because this version was not tested on open sheets. It goes on with v0.4’s memory of opponents.';
d.versions.splice(i+1,0,{version:'metagross-0.5',kind:'metagross',label:'Stockvish Metagross v0.5',start:null,end:null,accounts:['StockvishMetagross'],engine:'0d18ce2',
 player:'v0.4 with a new network, which is told directly who outspeeds whom and how much damage they do to each other, and without v0.4’s lean towards what ladder opponents tend to bring',
 team:'normal ladder: one team at a time, 250 games each',settings:o.settings,
 evidence:'The new network against the old one at equal time: 51.0% ± 1.3 of 4,000 games on a processor like the ladder machine’s, 52.5% ± 1.3 on an older kind. Showdown matches with closed sheets at 2 s a move against Salamence v1.3, 300 pairs: 52.8%, where v0.4 had 48.5% on the same pairs, a difference of +4.3 points (95% range -0.9 to +9.5). So a small gain is likely but not proven.',notes:NOTES});
const g=(file,why)=>({file,style:'its own',why});
Q.next={version:'metagross-0.5',from:'Metagross v0.5 takes over from v0.4. ',notes:NOTES,queue:[
 g('team-00.txt','v0.4 went 151-99 and v0.3 141-109 with this team, so the versions can be compared'),g('team-01.txt','v0.4 went 110-140 and v0.3 154-97 with it'),
 g('team-10.txt','v0.4 was playing it when v0.5 took over'),g('x-forge-floette-kingambit.txt','v0.4 went 138-113 with it'),g('x-garchompz-floette.txt','v0.4 went 135-116 with it'),
 g('x-team-a-fake-out.txt','v0.3 went 130-120 with it, and Salamence v1.4 and v1.7 play it too'),g('team-08.txt','v0.3 went 136-114 with it')]};
w(vf,d,'\n');w(qf,q);console.log('ok');
