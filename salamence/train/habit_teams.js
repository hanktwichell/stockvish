// v14.teams.js IN.jsonl OUT.jsonl: each filled ladder game as {g, us, a: our team, b: theirs (pastes), lead: [i, j], four: [..]} with indexes into b
const fs=require('fs'),E=require('path').join(__dirname,'../../engine/');const {Teams,toID}=require(E+'harness/lib/sd');
const base=s=>toID(s).replace(/mega[xyz]?$/,'');const out=[];let bad=0;
for(const l of fs.readFileSync(process.argv[2],'utf8').split('\n')){ if(!l)continue; const d=JSON.parse(l),[g,us]=d.id.split(':'),L=d.log.split('\n'),me='p'+(1+ +us),foe='p'+(2- +us);
  const sheet=s=>Teams.unpack(L.find(x=>x.startsWith('|showteam|'+s+'|')).slice(13)); const a=sheet(me),b=sheet(foe); if(!a||!b||a.length!==6||b.length!==6){bad++;continue}
  const ids=b.map(p=>base(p.species||p.name)); const seen=[]; for(const x of L){ if(!x.startsWith('|switch|'+foe)&&!x.startsWith('|drag|'+foe))continue; const sp=base(x.split('|')[3].split(',')[0]); let i=ids.indexOf(sp); if(i<0)i=ids.findIndex(y=>y.startsWith(sp.slice(0,6))); if(i<0){seen.push(-1);continue} if(!seen.includes(i))seen.push(i) }
  if(seen.length<2||seen.includes(-1)||seen.length>4){bad++;continue}
  out.push(JSON.stringify({g:+g,us:+us,a:Teams.export(a),b:Teams.export(b),lead:seen.slice(0,2),four:seen})) }
fs.writeFileSync(process.argv[3],out.join('\n')+'\n'); console.log(out.length,'games',bad,'left out');
