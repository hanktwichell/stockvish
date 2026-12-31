// The Garchomp test build (g3, no version number) takes Stockvish Bot when Dragonite v1.15's round of 250 ends. The owner, Dec 31, in the Garchomp manager's session: "yeah put it on stockvishy or stockvish bot, whichever isn't playing as ditto", then "stockvish bot".
//   node g3-setup.js [VERSIONS_JSON] [QUEUE_JSON]     ace-next.js makes the change by itself at the round's end
const fs=require('fs'),S='/tmp/claude-0/s/101101452924/scratchpad/ladder',vf=process.argv[2]||'/home/user/vgc-engine/ladder/versions.json',qf=process.argv[3]||S+'/ace-queue.json';
const w=(f,x,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,1)+e);fs.renameSync(f+'.tmp',f)},d=JSON.parse(fs.readFileSync(vf)),q=JSON.parse(fs.readFileSync(qf)),B=q.stockvishbot;
if(d.versions.some(v=>v.version==='garchomp-test')||B.next||B.version!=='1.15')throw Error('not now');
const NOTES='An early test, no numbered version, on Stockvish Bot after Dragonite v1.15, as the owner asked: 250 games, whatever the score. It doesn’t count for Garchomp’s final test. Any fault stops it.';
d.versions.push({version:'garchomp-test',kind:'garchomp',spec:'eng:2000:cts:pv=6800:ad:mem=mem-g3.json:mw=0.9/8@0.8:own:op:bk:tp=teams_md.json:again=700:path=garchomp-test',label:'Garchomp test build',start:null,end:null,accounts:['Stockvish Bot'],engine:'81cc5b2',
 player:'Salamence v1.6 with a new battle network, 6.8 s for team preview, and its own memory of opponents, empty at the start',team:'one team, 250 games',
 settings:'Reg M-D only, up to 3 games at a time, open team sheets declined, battle timer on, each move sent 1-3 s after the request, sooner when it is obvious',
 evidence:'On faster machines it beat Salamence v1.6 by 0.8 ± 0.7 points over 16,000 games; at this machine’s speed no gain has been shown (50.7 ± 0.7%, simulated). 600 games against itself without a fault.',notes:NOTES,
 aces:{account:'Stockvish Bot',guest:true,per:250,rounds:[]}});
B.next={version:'garchomp-test',from:'The Garchomp test build takes over from Dragonite v1.15 on Stockvish Bot, as the owner asked. ',notes:NOTES,queue:[{file:'d-00.txt',style:'its own',pinned:true,why:'Dragonite v1.14.1 and v1.15 have played 250 games each with this team on the same ladder'}]};
w(vf,d,'\n');w(qf,q);console.log('ok');
