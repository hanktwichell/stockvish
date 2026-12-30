// Metagross v0.4 (previews that expect what ladder opponents bring, the Imprison fix) takes over from v0.3 on the normal ladder; best of three stays on v0.2. The owner: a new version replaces the old one without asking each time.
//   node mg04-setup.js [VERSIONS_JSON] [LADDER_DIR]     then ace-next.js
const fs=require('fs'),[,,VF,LD]=process.argv,S=LD||__dirname,vf=VF||'/home/user/vgc-engine/ladder/versions.json',qf=S+'/ace-queue.json';
const w=(f,x,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,1)+e);fs.renameSync(f+'.tmp',f)},d=JSON.parse(fs.readFileSync(vf)),i=d.versions.findIndex(v=>v.version==='metagross-0.3'),o=d.versions[i],q=JSON.parse(fs.readFileSync(qf)),Q=q.stockvishmetagross;
if(Q.next||Q.version!=='metagross-0.3'||d.versions.some(v=>v.version==='metagross-0.4'))throw Error('not as expected');
const NOTES='Took over from v0.3 on the normal ladder on Dec 30; best of three stays on v0.2, because this version was not tested on open sheets. It goes on with v0.3’s memory of opponents.';
d.versions.splice(i+1,0,{version:'metagross-0.4',kind:'metagross',label:'Stockvish Metagross v0.4',start:null,end:null,accounts:['StockvishMetagross'],engine:'ef59aac',
 player:'v0.3 with team previews that expect what ladder opponents tend to lead and bring, learned from our own ladder games, and a fix for a rare illegal move while an opponent’s Imprison is up',
 team:'normal ladder: one team at a time, 250 games each',settings:o.settings,
 evidence:'Showdown matches with closed sheets at 2 s a move against Salamence v1.3, 300 pairs each: 48.5% with v0.4’s settings, 47.7% with v0.3’s, a difference of +0.8 points (95% range -4.4 to +6.1), so a check for harm and no proof of a gain. On recorded ladder games its previews were worth 2.2 ± 1.2 points more, judged by its own network.',notes:NOTES});
o.notes+=' It had only begun its round with Mega Floette Goodstuff (Kingambit) when v0.4 took over.';
const g=(file,why)=>({file,style:'its own',why});
Q.next={version:'metagross-0.4',from:'Metagross v0.4 takes over from v0.3. ',notes:NOTES,queue:[
 g('team-00.txt','v0.3 went 141-109 and v0.2 147-103 with this team, so the versions can be compared'),g('team-01.txt','v0.3 went 154-97 with it'),
 g('x-forge-floette-kingambit.txt','Tyranitar v1.12 went 169-82 with this six on its own spreads'),g('x-garchompz-floette.txt','Tyranitar v1.12 stood at 87-34 with this six on its own spreads when v1.13 took over'),
 g('team-10.txt','Salamence v1.0 went 153-97 with it'),g('team-03.txt','Tyranitar v1.12 went 130-120 with this six on its own spreads')]};
w(vf,d,'\n');w(qf,q);console.log('ok');
