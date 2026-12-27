// Salamence v1.5 takes v1.4's place in the shuffled round on the normal ladder: the same team, 250 games of its own, beside v1.3, whose round goes on. Best of three stays with v1.2.
// The owner, Dec 27, 20:13 UTC, in Salamence's session: "yes" to replacing v1.4 with v1.5 now.   node sal15-setup.js [VERSIONS_JSON]   (the queue and the campaign are the ones beside this script)
const fs=require('fs'),S=__dirname,vf=process.argv[2]||'/home/user/vgc-engine/ladder/versions.json',qf=S+'/ace-queue.json',af=S+'/ace-stockvishsalamence.json',now=new Date().toISOString().slice(0,19)+'Z';
const w=(f,x,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,1)+e);fs.renameSync(f+'.tmp',f)},d=JSON.parse(fs.readFileSync(vf)),q=JSON.parse(fs.readFileSync(qf)),c=JSON.parse(fs.readFileSync(af)),Q=q.stockvishsalamence,i=d.versions.findIndex(v=>v.version==='salamence-1.4'),o=d.versions[i],r=o.aces.rounds.at(-1);
if(d.versions.some(v=>v.version==='salamence-1.5')||Q.version!=='salamence-1.4'||Q.next||c.version!=='salamence-1.4'||c.combos.length!==3||c.combos[2].version||r.end||r.arm!=='ace1'||c.combos.some(x=>x.file!=='team-00.txt'))throw new Error('not as expected');
d.versions.splice(i+1,0,{version:'salamence-1.5',kind:'salamence',label:'Stockvish Salamence v1.5',start:now,end:null,accounts:['StockvishSalamence'],engine:'7953403',
 player:'v1.4 with two new networks: one for the battle, and a wider one of its own for team preview',
 team:'normal ladder: one team at a time, 250 games each',settings:o.settings,
 evidence:'On the same 1,200 simulator games against Dragonite v1.9 and Tyranitar v1.10, v1.5 won 733 and v1.4 won 715: 1.5 points more (95%: 2.0 fewer to 5.0 more), so not shown to be stronger there. Against v1.4 itself it won 53.4 ± 1.5% of 3,600 games.',
 notes:'Took v1.4’s place on the normal ladder on Dec 27, as the owner approved. It starts with v1.4’s team, shuffled together with v1.3, until it has 250 games. Best of three stays with v1.2.',
 aces:{account:'StockvishSalamence',per:250,rounds:[{arm:'ace1',team:r.team,style:r.style,start:now,end:null,why:'v1.2, v1.3 and v1.4 played this team, so the versions can be compared'}]}});
r.end=now;o.end=now;o.notes+=' v1.5 took its place on Dec 27, before its 250 games were over.';
d.rotation.push({date:now,takes_effect:'now',change:'Salamence v1.5 takes v1.4’s place on StockvishSalamence’s normal ladder with the same team, Recommended S (ladder Snow), shuffled together with v1.3, for 250 games of its own.'});
Q.version='salamence-1.5';c.version='salamence-1.5';c.spec.ace1=c.spec.ace1.replaceAll('/salamence-v1.4/','/salamence-v1.5/');
if(!c.spec.ace1.includes('/shared/mem-shared.json:by=salamence:mw=0.9/8@0.8:own:op:bk:')||c.spec.ace1.includes('v1.4'))throw new Error('spec');
w(vf,d,'\n');w(qf,q);w(af,c);console.log('ok');
