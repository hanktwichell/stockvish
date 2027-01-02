// same.js HARNESS TEAMS FROM TO: seeded games with the stub engine (random legal answers), a fresh pair of players for every game, open sheets in even games, closed in odd; per game a sum over the log and both sides' choices, turns, refusals, whether Imprison was used
let sd=1; Math.random=()=>{ sd=(sd*1103515245+12345)%2147483648; return sd/2147483648; };   // the stub's seed comes from it
const [H,T,F,N]=process.argv.slice(2), crypto=require('crypto'); const {runBattle}=require(H+'/battle'); const {makePlayer}=require(H+'/players'); const {loadTeams}=require(H+'/lib/teams'); const teams=loadTeams(T);
(async()=>{ for(let g=+F;g<+N;g++){ sd=g*7919+1; const mode=g%2?'cts':'ots', A=makePlayer('stub:20:'+mode), B=makePlayer('stub:20:'+mode), a=teams[(g*7)%teams.length], b=teams[(g*13+5)%teams.length];
 const res=await runBattle({seed:'same'+g,p1:{name:'A',team:a.sets,player:A},p2:{name:'B',team:b.sets,player:B},keepLog:true}), L=JSON.stringify([res.log,res.inputLog]).replace(/\|t:\|\d+/g,'');
 console.log(g,mode,crypto.createHash('sha1').update(L).digest('hex').slice(0,12),res.turns,'refused',res.errors.length,'imprison',/Imprison/.test(L)); await A.close(); await B.close(); } })();
