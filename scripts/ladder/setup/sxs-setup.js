// Salamence v1.4 and v1.6 side by side on StockvishSalamence's normal ladder: Team S Snow, 250 new games each, dealt together (the owner, Dec 30, in Salamence's session: "yes, run v1.4 and v1.6 side by side").
//   node sxs-setup.js [VERSIONS_JSON] [OUT_JSON]     v1.6's round with Team A Fake Out waits meanwhile (PAUSE-stockvishsalamence)
const fs=require('fs'),S='/tmp/claude-0/s/101101452924/scratchpad/ladder',vf=process.argv[2]||'/home/user/vgc-engine/ladder/versions.json',of=process.argv[3]||S+'/sxs.json';
const w=(f,x,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,1)+e);fs.renameSync(f+'.tmp',f)},d=JSON.parse(fs.readFileSync(vf)),v=d.versions.find(v=>v.version==='salamence-1.6');if(v.trial)throw Error('already set up');
const now=new Date().toISOString().slice(0,19)+'Z',spec=x=>`eng:2000:cts:pv=7200:ad:mem=${S}/shared/mem-shared.json:by=salamence:mw=0.9/8@0.8:own:op:bk:tp=${S}/salamence-v${x}/engine/data/teams_md.json:path=${S}/salamence-v${x}/engine.sh`;
if(spec('1.6')!==JSON.parse(fs.readFileSync(S+'/ace-stockvishsalamence.json')).spec.ace2)throw Error('not the settings v1.6 plays with');
v.trial={start:now,per:250,teams:['Recommended S (ladder Snow)'],sides:[{name:'Salamence v1.6',version:'salamence-1.6',arm:'side'},{name:'Salamence v1.4',version:'salamence-1.4',arm:'side'}]};
d.rotation.push({date:now,takes_effect:'now',change:'StockvishSalamence plays Salamence v1.4 and v1.6 side by side with Recommended S (ladder Snow), shuffled together, 250 games each, as the owner asked. v1.6’s round with Team A Fake Out goes on afterwards.'});
w(vf,d,'\n');w(of,{version:'salamence-1.6',per:250,combos:['1.6','1.4'].map(x=>({file:'team-00.txt',arm:'side',version:'salamence-'+x,spec:spec(x)}))});console.log('ok');
