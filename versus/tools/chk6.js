const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
await Promise.all(['salamence5','salamence6','elo'].flatMap(n=>[1280,390].map(async w=>{const p=await b.newPage({viewport:{width:w,height:800}});const e=[];p.on('pageerror',x=>e.push(String(x)));p.on('response',r=>{if(r.status()>=400&&r.url().includes('localhost'))e.push(r.status()+' '+r.url())});
await p.goto(`http://localhost:8931/versus/${n}/`);await p.waitForTimeout(2500);await p.getByText('Skip to the result').click({timeout:1500}).catch(()=>{});await p.waitForTimeout(1500);
const t=await p.locator('body').innerText();const over=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
console.log(n,w,'errors',e.length,e[0]||'','overflow',over,'|',(t.match(/[^\n]*games played[^\n]*/)||[''])[0].slice(0,160),'|',(t.match(/\d[\d,]*–\d[\d,]*/)||[''])[0]);
if(w==1280)await p.screenshot({path:`/tmp/claude-0/s/749515523639/scratchpad/c-${n}.png`})})));await b.close()})()
