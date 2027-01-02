// Metagross v0.6 (v0.5.1 with a network trained on more games) takes over on the normal ladder when v0.5.1's round ends (ace-next.js does it from `next`); best of three stays on v0.2. The owner: a new version replaces the old one without asking each time.
//   node mg06-setup.js [VERSIONS_JSON] [LADDER_DIR]
const fs=require('fs'),[,,VF,LD]=process.argv,S=LD||__dirname,vf=VF||'/home/user/vgc-engine/ladder/versions.json',qf=S+'/ace-queue.json';
const w=(f,x,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,1)+e);fs.renameSync(f+'.tmp',f)},d=JSON.parse(fs.readFileSync(vf)),i=d.versions.findIndex(v=>v.version==='metagross-0.5.1'),o=d.versions[i],q=JSON.parse(fs.readFileSync(qf)),Q=q.stockvishmetagross;
if(Q.next||Q.version!=='metagross-0.5.1'||d.versions.some(v=>v.version==='metagross-0.6'))throw Error('not as expected');
const NOTES='Takes over from v0.5.1 on the normal ladder; best of three stays on v0.2, because this version was not tested on open sheets. It goes on with v0.5.1’s memory of opponents.';
d.versions.splice(i+1,0,{version:'metagross-0.6',kind:'metagross',label:'Stockvish Metagross v0.6',start:null,end:null,accounts:['StockvishMetagross'],engine:'5a9042b',
 player:'v0.5.1 with a new network of the same size, trained from scratch on 900,000 of its own games instead of 600,000; nothing else changed',
 team:'normal ladder: one team at a time, 250 games each',settings:o.settings,
 evidence:'Against the previous network at equal search steps: 51.2% ± 0.9 of 8,000 games. Full-time matches against Salamence v1.3, 600 games each on the same pairings: 56.0% with the new network and 50.8% with the previous one, a difference of +5.2 points (95% range +0.4 to +9.9). So it is probably a little stronger; the real gain is likely nearer 1 point than 5.',notes:NOTES});
const g=(file,why)=>({file,style:'its own',why});
Q.next={version:'metagross-0.6',from:'Metagross v0.6 takes over from v0.5.1. ',notes:NOTES,queue:[
 g('team-00.txt','v0.5.1, v0.5 and v0.4 all played 250 games with this team, so the versions can be compared'),g('team-01.txt','v0.5 went 128-122 and v0.4 110-140 with it'),
 g('team-10.txt','v0.5 went 57-39 with it before v0.5.1 took over'),g('x-forge-floette-kingambit.txt','v0.4 went 138-113 with it'),g('x-garchompz-floette.txt','v0.4 went 135-116 with it'),
 g('x-team-a-fake-out.txt','v0.3 went 130-120 with it, and Salamence v1.7 162-90'),g('team-08.txt','v0.3 went 136-114 with it')]};
w(vf,d,'\n');w(qf,q);console.log('ok');
