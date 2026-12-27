// The games the shared memory learns from: links, named by room number, to the closed-sheet games of the normal ladder. Games between our own accounts are left out.
//   node shared-links.js GAMES_DIR LINK_DIR    adds the new ones
const fs=require('fs'),path=require('path'),L=require('/home/user/vgc-engine/ladder/labels.js'),[G,D]=process.argv.slice(2);fs.mkdirSync(D,{recursive:true});
const seenF=D+'.seen',seen=new Set(fs.existsSync(seenF)?fs.readFileSync(seenF,'utf8').split('\n'):[]),add=[];let n=0,open=0,own=0,odd=0;
for(const f of fs.readdirSync(G)){if(!f.endsWith('.json')||seen.has(f))continue;const r=/-gen9championsvgc2026regmd-(\d+)/.exec(f);if(!r){odd++;add.push(f);continue}
 let g;try{g=JSON.parse(fs.readFileSync(path.join(G,f)))}catch{continue}   // being written: next time
 add.push(f);if(!g.log||!g.side||!/^(win|loss|tie)$/.test(g.result)){odd++;continue}
 if(L.own(g.opponent)){own++;continue}
 const log=Array.isArray(g.log)?g.log:String(g.log).split('\n');if(g.ots||log.some(l=>l.startsWith('|showteam|'))){open++;continue}
 try{fs.symlinkSync(path.join(G,f),path.join(D,`battle-${r[1]}.json`));n++}catch(e){if(e.code!=='EEXIST')throw e}}
if(add.length)fs.appendFileSync(seenF,add.join('\n')+'\n');console.log(`${n} games added; left out: ${open} with open sheets, ${own} between our accounts, ${odd} other`);
