// Stockvishy plays Dragonite v1.14.1 on the normal ladder with the search's three best teams, cautious, 250 games each, dealt together (the owner, Dec 29: "yes, start stockvishy with those three teams").
//   node vishy-setup.js [VERSIONS_JSON] [OUT_JSON]
const fs=require('fs'),S='/tmp/claude-0/s/101101452924/scratchpad/ladder',vf=process.argv[2]||'/home/user/vgc-engine/ladder/versions.json',of=process.argv[3]||S+'/vishy.json';
const w=(f,x,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,1)+e);fs.renameSync(f+'.tmp',f)},d=JSON.parse(fs.readFileSync(vf)),v=d.versions.find(v=>v.version==='1.14.1');if(v.side)throw Error('already set up');
const now=new Date().toISOString().slice(0,19)+'Z',name=f=>/^=+ *\[[^\]]*\] *(.*?) *=+/.exec(fs.readFileSync(S+'/teamfiles/'+f,'utf8'))[1].replace(/^.*\//,'');
const T=[['d-09.txt','rated 1804 ± 20 (144-106) in the search for the best team and play style, the best pair there; now with Dragonite’s own spreads'],['team-01.txt','rated 1801 (145-105) in the search, second best'],['x-match-basculegion.txt','rated 1794 (142-108) in the search, third best']];
v.side={account:'Stockvishy',per:250,rounds:T.map(([f,why],i)=>({arm:'vishy'+(i+1),team:name(f),style:'cautious',start:now,end:null,why}))};
if(!v.accounts.includes('Stockvishy'))v.accounts.push('Stockvishy');
d.rotation.push({date:now,takes_effect:'now',change:'Stockvishy plays Dragonite v1.14.1 with the three best teams from its search, all cautious, 250 games each, shuffled together.'});
w(vf,d,'\n');const spec=JSON.parse(fs.readFileSync(S+'/v1141.json')).spec.cautious;
w(of,{version:'1.14.1',per:250,spec:{vishy1:spec,vishy2:spec,vishy3:spec},combos:T.map(([f],i)=>({file:f,arm:'vishy'+(i+1)}))});console.log('ok');
