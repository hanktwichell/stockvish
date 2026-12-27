// Salamence v1.4 joins v1.2 and v1.3 on the normal ladder: the same team, shuffled together, until each has 250 games. It uses the memory all our bots share.
// The owner, Dec 26, in Salamence's session: "keep going until v1.4 is on the ladder", "yes, use the shared memory in v1.4".   node sal14-setup.js [VERSIONS_JSON]   (the queue and the campaign are the ones beside this script)
const fs=require('fs'),S=__dirname,LIVE='/tmp/claude-0/s/101101452924/scratchpad/ladder',vf=process.argv[2]||'/home/user/vgc-engine/ladder/versions.json',qf=S+'/ace-queue.json',af=S+'/ace-stockvishsalamence.json',now=new Date().toISOString().slice(0,19)+'Z';
const w=(f,x,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,1)+e);fs.renameSync(f+'.tmp',f)},d=JSON.parse(fs.readFileSync(vf)),q=JSON.parse(fs.readFileSync(qf)),c=JSON.parse(fs.readFileSync(af)),Q=q.stockvishsalamence,i=d.versions.findIndex(v=>v.version==='salamence-1.3'),o=d.versions[i],r=o.aces.rounds.at(-1);
if(d.versions.some(v=>v.version==='salamence-1.4')||Q.version!=='salamence-1.3'||Q.next||Q.also!=='salamence-1.2'||c.combos.length!==2||r.end||r.arm!=='ace1'||c.combos.some(x=>x.file!=='team-00.txt'))throw new Error('not as expected');
d.versions.splice(i+1,0,{version:'salamence-1.4',kind:'salamence',label:'Stockvish Salamence v1.4',start:now,end:null,accounts:['StockvishSalamence'],engine:'a2f1621',
 player:'v1.3 that expects what ladder opponents bring: at team preview it leans on a model of how ladder players pick their four and their leads, and on the memory of opponents that all our bots share',
 team:'normal ladder: one team at a time, 250 games each',settings:o.settings,
 evidence:'On the same 1,200 simulator games against Dragonite v1.7 and Tyranitar v1.6, v1.4 won 744 and v1.3 won 747: 0.2 points fewer (95%: 3.8 fewer to 3.3 more), so level with it. The change is made for ladder opponents, which those two aren’t.',
 notes:'On the normal ladder since Dec 26, as the owner asked. It joined v1.2 and v1.3 with the same team: they are shuffled together, so they meet the same opponents at the same hours, until each has 250 games. Best of three stays with v1.2.',
 aces:{account:'StockvishSalamence',per:250,rounds:[{arm:'ace1',team:r.team,style:r.style,start:now,end:null,why:'v1.2 and v1.3 are playing this team; shuffled together, the versions can be compared fairly'}]}});
o.notes+=' From later that day v1.4 plays beside them.';
d.rotation.push({date:now,takes_effect:'now',change:'Salamence v1.4 joins v1.2 and v1.3 on StockvishSalamence’s normal ladder with the same team, Recommended S (ladder Snow), shuffled together until each has 250 games.'});
Q.version='salamence-1.4';Q.also=['salamence-1.2','salamence-1.3'];
const [a,b]=c.combos,s13=c.spec.ace1,spec=s13.replaceAll('/salamence-v1.3/','/salamence-v1.4/').replace(`mem=${LIVE}/mem-salamence-v1.2.json:mw=0.9/4:`,`mem=${LIVE}/shared/mem-shared.json:by=salamence:mw=0.9/8@0.8:`);
if(!spec.includes('/shared/mem-shared.json:by=salamence:mw=0.9/8@0.8:own:op:bk:')||spec.includes('v1.3'))throw new Error('spec');
w(vf,d,'\n');w(qf,q);w(af,{version:'salamence-1.4',per:250,spec:{ace1:spec},combos:[a,{file:b.file,arm:b.arm,version:'salamence-1.3',spec:s13},{file:'team-00.txt',arm:'ace1'}]});console.log('ok');
