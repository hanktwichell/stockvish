// node combos-json.js CAMPAIGN.json GAMES_DIR MEMFILE → [{file, arm, spec, left}] for ladder.js --combos (left = per - games already played as that version; a pair with `weight` W is W entries, so it is dealt W times a round)
const fs=require('fs'),path=require('path');const [cf,dir,mem]=process.argv.slice(2);const c=JSON.parse(fs.readFileSync(cf));
const n={};for(const l of require('child_process').execFileSync('node',[path.join(__dirname,'combo-count.js'),dir],{encoding:'utf8',maxBuffer:1e8}).trim().split('\n')){const [k,x]=l.split('\t');n[k]=+x}
console.log(JSON.stringify(c.combos.flatMap(x=>{const team=/^=+ *\[[^\]]*\] *(.*?) *=+/.exec(fs.readFileSync(path.join(__dirname,'teamfiles',x.file),'utf8'))[1];
 const e={file:path.join(__dirname,'teamfiles',x.file),arm:x.arm,spec:(x.spec??c.spec[x.arm]).replace('mem=MEM','mem='+mem),left:Math.max(0,(x.per??c.per)-(n[`${x.version??c.version}|${x.arm}|${team}`]||0))},W=x.weight||1;
 return Array.from({length:W},(_,i)=>({...e,left:Math.floor((e.left+i)/W)}))}),null,1));
