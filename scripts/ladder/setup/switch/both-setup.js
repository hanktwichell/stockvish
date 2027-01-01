// Dragonite v1.15 and v1.14.1 both play the normal ladder (the owner, Dec 30: "both. one on stockvishy or stockvish bot, whichever ditto singles isnt using"): v1.15 on Stockvish Bot from now, v1.14.1 stays on StockvishDragonite and goes on with the next teams. Same teams, same order, same style.
//   node both-setup.js [VERSIONS_JSON] [QUEUE_JSON] [ACE_JSON]
const fs=require('fs'),S='/tmp/claude-0/s/101101452924/scratchpad/ladder',vf=process.argv[2]||'/home/user/vgc-engine/ladder/versions.json',qf=process.argv[3]||S+'/ace-queue.json',af=process.argv[4]||S+'/ace-stockvishbot.json';
const w=(f,x,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,1)+e);fs.renameSync(f+'.tmp',f)},d=JSON.parse(fs.readFileSync(vf)),q=JSON.parse(fs.readFileSync(qf)),D=q.stockvishdragonite,o=d.versions.find(v=>v.version==='1.14.1'),n=d.versions.find(v=>v.version==='1.15');
if(q.stockvishbot||n.aces||D.version!=='1.14.1'||!D.next||D.next.version!=='1.15')throw Error('not now');
const now=new Date().toISOString().slice(0,19)+'Z',N=D.next.queue,c=(x,why)=>({...x,style:'cautious',pinned:true,why:why||x.why}),first=N[0],rest=N.slice(1).filter(x=>x.file!=='team-01.txt'),A=N.find(x=>x.file==='team-01.txt');if(first.file!=='n-team-s-basculegion-regidrago.txt'||rest.length!==3||!A)throw Error('queue changed');
delete D.next;D.queue=[...D.queue,...rest.map(x=>c(x))];                      // Team A: Stockvishy is playing it with v1.14.1
q.stockvishbot={account:'Stockvish Bot',version:'1.15',queue:[c(first),...rest.map(x=>c(x)),c(A)]};
const name=f=>/^=+ *\[[^\]]*\] *(.*?) *=+/.exec(fs.readFileSync(S+'/teamfiles/'+f,'utf8'))[1].replace(/^.*\//,'');
n.start=now;n.accounts=['Stockvish Bot'];n.notes='Plays on Stockvish Bot beside v1.14.1, as the owner asked, with the same teams in the same order. v1.14.1 goes on on StockvishDragonite and in best of three.';
n.aces={account:'Stockvish Bot',guest:true,per:250,rounds:[{arm:'ace1',team:name(first.file),style:'cautious',start:now,end:null,why:first.why}]};
o.notes=o.notes.replace(/\.$/,'')+'. v1.15 plays beside it on Stockvish Bot.';
d.rotation.push({date:now,takes_effect:'now',change:'Dragonite v1.15 starts on Stockvish Bot, as the owner asked, first with '+name(first.file)+', cautious, for 250 games. Dragonite v1.14.1 stays on StockvishDragonite and goes on with the next teams.'});
w(vf,d,'\n');w(qf,q);w(af,{version:'1.15',per:250,spec:{ace1:JSON.parse(fs.readFileSync(S+'/v115.json')).spec.cautious},combos:[{file:first.file,arm:'ace1'}]});console.log('ok');
