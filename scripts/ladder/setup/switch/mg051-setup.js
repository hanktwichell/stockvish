// Metagross v0.5.1 (remembers a returning opponent's turn 1) takes over from v0.5 on the normal ladder; best of three stays on v0.2. The owner: a new version replaces the old one without asking each time.
//   node mg051-setup.js [VERSIONS_JSON] [LADDER_DIR]     then ace-next.js
const fs=require('fs'),[,,VF,LD]=process.argv,S=LD||__dirname,vf=VF||'/home/user/vgc-engine/ladder/versions.json',qf=S+'/ace-queue.json';
const w=(f,x,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,1)+e);fs.renameSync(f+'.tmp',f)},d=JSON.parse(fs.readFileSync(vf)),i=d.versions.findIndex(v=>v.version==='metagross-0.5'),o=d.versions[i],q=JSON.parse(fs.readFileSync(qf)),Q=q.stockvishmetagross;
if(Q.next||Q.version!=='metagross-0.5'||d.versions.some(v=>v.version==='metagross-0.5.1'))throw Error('not as expected');
const NOTES='Took over from v0.5 on the normal ladder on Jan 1; best of three stays on v0.2, because this version was not tested on open sheets. It goes on with v0.5’s memory of opponents.';
d.versions.splice(i+1,0,{version:'metagross-0.5.1',kind:'metagross',label:'Stockvish Metagross v0.5.1',start:null,end:null,accounts:['StockvishMetagross'],engine:'8b60c72',
 player:'v0.5, which now also remembers what a returning opponent did on turn 1 from the same two leads, and partly expects it again; nothing changes against new opponents or after turn 1',
 team:'normal ladder: one team at a time, 250 games each',settings:o.settings,
 evidence:'With the turn 1 memory against without it, at equal search steps: 51.9% ± 3.0 of 1,000 games. Showdown matches at 0.5 s a move against Salamence v1.3, 1,200 games each on the same pairings: 54.9% with it and 51.1% without, a difference of +3.8 points (95% range -0.1 to +7.8). So a gain is likely but not proven, and it should be smaller where opponents rarely come back.',notes:NOTES});
const g=(file,why)=>({file,style:'its own',why});
Q.next={version:'metagross-0.5.1',from:'Metagross v0.5.1 takes over from v0.5. ',notes:NOTES,queue:[
 g('team-00.txt','v0.5 went 129-121 and v0.4 151-99 with this team, so the versions can be compared'),g('team-01.txt','v0.5 went 128-122 and v0.4 110-140 with it'),
 g('team-10.txt','v0.5 was playing it when v0.5.1 took over'),g('x-forge-floette-kingambit.txt','v0.4 went 138-113 with it'),g('x-garchompz-floette.txt','v0.4 went 135-116 with it'),
 g('x-team-a-fake-out.txt','v0.3 went 130-120 with it, and Salamence v1.7 162-90'),g('team-08.txt','v0.3 went 136-114 with it')]};
w(vf,d,'\n');w(qf,q);console.log('ok');
