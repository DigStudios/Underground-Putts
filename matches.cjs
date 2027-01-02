const fs=require('node:fs'),vm=require('node:vm'),EventEmitter=require('node:events'), assert=require('node:assert/strict');
process.env.PUTT_DB=":memory:";
const league=require('../league.cjs'),sim=require('../sim.js'),source=fs.readFileSync(require('node:path').join(__dirname,'..','server.js'),'utf8');
const mockWeb=new EventEmitter();
const api=vm.runInNewContext(source.slice(0,source.indexOf('async function start()'))+'\n;({rooms,loadHole,finishHole,step,drop,info,auth,saveEntries,pending,openOutbox,limitTest:n=>verifying=n})',{module:{exports:{}},__dirname:require('node:path').resolve(__dirname,'..'),process:{env:{PUTT_DB:':memory:',PUTT_OUTBOX:':memory:'}},console,setInterval(){},setTimeout(){},clearTimeout(){},setImmediate,require(s){
if(s==='./build-offline.cjs')return {};
if(s==='./turso.cjs')return {config:()=>null};
if(s==='./ws-index.cjs')return {WebSocketServer:class {constructor(){return mockWeb}}};
if(s==='http')return {createServer(){}};
return require(s.startsWith('.')?'../'+s.slice(2):s)
}});
class Client extends EventEmitter{
 constructor(){super();this.logs=[];this.readyState=1;mockWeb.emit('connection',this,{headers:{}})}
 send(s){this.logs.push(JSON.parse(s))}
 async post(t,data){this.emit('message',JSON.stringify({t,...data}));await new Promise(r=>setImmediate(r))}
 close(){this.readyState=3;this.emit('close')}
}
const make=(id,score=4,out='holed',acc='user'+id)=>({id,tag:'player'+id,name:'Name'+id,account:acc,sc:[...Array(8).fill(score),out==='holed'?score:9],outcomes:[...Array(8).fill('holed'),out]});
const pod=(id,...p)=>league.podium({set:{mode:'ranked'},public:true,players:new Map(p.map(x=>[x.id,x])),coinEvent:id});

;(async()=>{
 await api.auth.ready()
 const a=new Client(),b=new Client(),key='a'.repeat(48)
 for(const [p,k] of [[a,key],[b,'b'.repeat(48)]])await p.post('identity',{key:k})
 await a.post('create',{public:true,name:'LocalTest'})
 const code=a.logs[0].code,r=api.rooms.get(code)
 await b.post('join',{code,name:'OtherTest'})
 assert.ok([...r.players.values()].every(p=>/^Golfer [0-9]{7}$/.test(p.name)))
 await a.post('emote',{index:1});assert.match(b.logs.at(-1).name,/^Golfer /)
 await a.post('set',{mode:'cup',course:0,second:2})
 await a.post('start');assert.match(a.logs.at(-1).text,/Waiting/)
 for (let leg=1;leg<=4;leg++){
   await b.post('ready',{ready:true});await a.post('start')
   if(leg%2){
     assert.equal(r.phase,"vote");assert.equal(r.ballot.slot,1)
     const first=r.ballot.id
     await a.post("vote",{id:first,course:4})
     await a.post("vote",{id:first,course:0})
     assert.equal(r.ballot.choices.size,1)
     assert.equal(b.logs.at(-1).ballot.counts[4],0)
     await b.post("vote",{id:first,course:0})
     assert.equal(r.phase,"reveal");assert.equal(r.ballot.chosen,0)
     api.step(r,r.ballot.until-1);assert.equal(r.phase,"reveal")
     api.step(r,r.ballot.until)
     assert.equal(r.ballot.slot,2);assert.equal(r.ballot.blocked,0)
     const second=r.ballot.id
     await a.post("vote",{id:first,course:4})
     await a.post("vote",{id:second,course:0})
     assert.equal(r.ballot.choices.size,0)
     for(const player of [a,b])await player.post("vote",{id:second,course:2})
     assert.equal(r.ballot.chosen,2)
     api.step(r,r.ballot.until)
   }
   assert.equal(r.phase,"play")
   assert.equal(r.set.course,leg%2?0:2)
   for(let h=0;h<9;h++){
     if(h>0)api.loadHole(r,h)
     for(const p of r.players.values()){p.st=3+p.id;p.outcome='holed';p.done=true}
     api.finishHole(r)
   }
   assert.equal(r.podium[0].coins,leg%2?0:35)
 }
 await a.post('lobby');assert.equal(r.set.course,0)
 a.close();assert.equal(r.host,2)
 const c=new Client();await c.post('identity',{key});await c.post('resume',{code,token:a.logs[0].token});assert.equal(c.logs[0].id,1)
 assert.deepEqual(pod('timeout',make(1,3,'timeout'),make(2,4),make(3,5)).map(x=>x.coins),[0,35,0])
 assert.deepEqual(pod('dupe',make(1,3),make(2,4,'holed','user1'),make(3,5),make(4,6)).map(x=>x.coins),[35,0,25,0])
 assert.deepEqual(pod('tie',make(1,3),make(2,3),make(3,4)).map(x=>x.coins),[30,30,0])
 assert.deepEqual(pod('tie2',make(1,3),make(2,3),make(3,3)).map(x=>x.coins),[20,20,20])
 const full=Array.from({length:4},(_,i)=>make(i+20,i+2))
 for(let k=0;k<2;k++)assert.deepEqual(pod('full',...full).map(x=>x.coins),[35,25,15,0])
 assert.deepEqual(full.map(p=>league.balance(p.account)),[35,25,15,0])
 const room={players:new Map(full.map(p=>[p.id,p])),set:{mode:"ranked"},public:false,coinEvent:'private'}
 assert.deepEqual(league.podium(room).map(r=>r.coins),[0,0,0,0])
 assert.deepEqual(league.podium({...room,match:true,coinEvent:'division'}).map(r=>r.coins),[35,25,15,0])
 assert.deepEqual(pod('tie23',make(41,2),make(42,3),make(43,3),make(44,4)).map(x=>x.coins),[35,20,20,0])
 console.log("Verified public and division podiums, private rooms, ties and duplicate claims.")
 const sql='INSERT INTO rounds(player,name,course,mode,strokes,played) VALUES(?,?,?,?,?,?)'
 league.accountQuery([[sql,['old','old',0,'ranked',22,Date.now()]]])
 league.record({set:{mode:'ranked',course:0},players:new Map([[13,make(13,3)]])})
 league.record({set:{mode:'ranked',course:1},players:new Map([[13,{...make(13,3),sc:[1,1,3,3,3,3,3,3,3]}]])})
 assert.deepEqual(league.board().map(r=>[r.player,r.aces]),[['player13',2]])
 for(let i=0;i<1002;i++)league.accountQuery([[sql,['sample'+i,'sample'+i,0,'ranked-18',25,Date.now()]]])
 await c.post('standings')
 assert.ok(c.logs.at(-1).rows.some(x=>x.player==='player13'&&x.aces===2&&/^Golfer /.test(x.name)))
 {
 const players=Array.from({length:13},()=>new Client());
 for(let [idx,p] of players.entries()){await p.post('identity',{key:idx.toString(16).repeat(48)});await p.post('balance');}
 const host=players[0];
 await host.post("create",{name:"Alice",public:true});
 let code=host.logs.find(x=>x.t==='joined').code,r=api.rooms.get(code);
 for(const [i,p] of players.entries())if(i){await p.post('join',{name:'Player'+i,code});await p.post('ready',{ready:true})}
 assert.equal(r.players.size,12);assert.equal(players[12].logs.at(-1).text,"Room is full");
 await host.post("start");
 const voteId=r.ballot.id
 assert.ok(r.ballot.until-Date.now()>14000)
 for(const player of players.slice(0,11))await player.post("vote",{id:voteId,course:0})
 assert.equal(r.phase,"vote")
 await players[11].post("vote",{id:voteId,course:5})
 assert.equal(r.phase,"reveal")
 assert.equal(r.ballot.chosen,0)
 api.step(r,r.ballot.until);
 for(const p of players.slice(0,12))await p.post('loaded23',{round:1,H:0});
 api.step(r,Date.now());assert.equal(r.stage23,"flight");
 r.flightAt=Date.now()-r.flightMs;
 for(const p of players.slice(0,12))await p.post('landed23',{round:1,H:0});
 api.step(r,Date.now());assert.equal(r.stage23,null);
 r.go=Date.now();r.end=r.go+r.playMs;
 for(const p of players.slice(0,12))await p.post('shot',{round:1,H:0,k:1,pw:.75,a:0});
 for(let i=0;i<1450;i++)api.step(r,r.go+1000*i/60);
 for(let q of r.players.values()){assert.equal(q.st,1);assert.equal(q.moving,false);assert.equal(Number.isFinite(q.z),true)}
 console.log("12 players, 13th rejected, load/fly/countdown and first 12 shots ok");
 api.step(r,r.end);assert.equal(r.phase,"between");console.log("timeout check",r.players.get(host.logs.find(x=>x.t==="joined").id).sc);
 // One player has already cleared the rim at the deadline. Only that ball may finish.
 api.loadHole(r,1);r.stage23=null;r.go=Date.now()-20000;r.end=Date.now()
 const h=r.sim.course(1,r.seed,r.set.course,r.set.limit)
 const [sunk,late]=r.players.values()
 Object.assign(sunk,{x:h.cup.x,z:h.cup.z,cup:true,y:-.4,vy:-.2,rest:.1,st:2,moving:true})
 Object.assign(late,{x:h.cup.x,z:h.cup.z,cup:true,y:-.1,vy:-.2,st:3,moving:true})
 for(let t=0;t<50;t++)api.step(r,r.end+t*1000/60)
 assert.equal(r.phase,"play");assert.equal(sunk.done,false);assert.equal(late.moving,false)
 for(let t=50;t<70;t++)api.step(r,r.end+t*1000/60)
 assert.equal(sunk.outcome,"holed");assert.equal(r.phase,"play")
 for(let t=70;t<160;t++)api.step(r,r.end+t*1000/60)
 assert.equal(r.phase,"between");assert.equal(sunk.sc[1],2);assert.equal(late.outcome,"timeout")

 }
 const d=new Client(),e=new Client(),f=new Client()
 for(const p of [d,e,f])await p.post('identity',{key})
 await d.post('match11',{name:'Ann'});await e.post('match11',{name:'Ann'})
 assert.notEqual(d.logs[0].code,e.logs[0].code)
 await f.post('join',{code:d.logs[0].code,name:'Ann'});assert.match(f.logs.at(-1).text,/already/)
 d.close();e.close()
 const g=new Client();await g.post('identity',{key:'f'.repeat(48)});await g.post('match11',{name:'Fred'})
 assert.ok(![e.logs[0].code,d.logs[0].code].includes(g.logs[0].code))
 await g.post('start');assert.match(g.logs.at(-1).text,/another golfer/)
 {
 const host=new Client(),partner=new Client()
 await host.post("identity",{key:"1c".repeat(24)})
 await partner.post("identity",{key:"1d".repeat(24)})
 await host.post("create",{public:false})
 const code=host.logs[0].code,r=api.rooms.get(code)
 await partner.post("join",{code})
 await partner.post("ready",{ready:true})
 await host.post("start")
 const id=r.ballot.id
 await partner.post("vote",{id,course:2})
 const resumed=new Client()
 await resumed.post("identity",{key:"1d".repeat(24)})
 await resumed.post("resume",{token:partner.logs[0].token,code})
 assert.equal(resumed.logs.at(-1).ballot.counts[2],1)
 assert.equal(resumed.logs.some(m=>m.t==="hole"),false)
 await host.post("vote",{id,course:4})
 assert.equal(r.ballot.via,"tie");assert.ok([2,4].includes(r.ballot.chosen))
 const saved=r.ballot.chosen
 await host.post("vote",{id,course:1});assert.equal(r.ballot.chosen,saved)
 api.step(r,r.ballot.until);assert.equal(r.set.course,saved)
 api.rooms.delete(code)
 }
 {
 const ranked=new Client()
 // Use a fresh player. The earlier Cup winner may have moved up divisions.
 await ranked.post("identity",{key:"d6".repeat(24)})
 await ranked.post("match11")
 const room=api.rooms.get(g.logs[0].code)
 assert.equal(ranked.logs[0].code,room.code)
 await ranked.post("ready",{ready:true});await g.post("start")
 assert.equal(room.phase,"vote")
 api.step(room,room.ballot.until)
 assert.equal(room.ballot.via,"random")
 assert.ok(room.ballot.chosen>=0&&room.ballot.chosen<5)
 api.step(room,room.ballot.until);assert.equal(room.phase,"play")
 }
 console.log("Verified 15-second ballots, early finish, changing votes, ties, reconnect, random timeout, Cup exclusion and ranked start.")
 api.limitTest(3)
 await f.post('trail',{group:0,runs:[[],[],[]]});assert.equal(f.logs.at(-1).code,"VERIFIER_BUSY")
 assert.equal(f.logs.at(-1).retryable,true)
 api.limitTest(0)
 await f.post('trail',{group:0,runs:[[],[],[]]});assert.match(f.logs.at(-1).text,/confirm/)
 {
   const saved=api.auth.session
   const golfer='88'.repeat(32)
   api.auth.session=async()=>({username:"Lzz",golfer,expires:Date.now()+120000})
   const signed=new Client(),guest=new Client()
   await signed.post("identity",{key:api.auth.idFor(golfer)})
   api.auth.session=saved
   await signed.post("create",{public:true,name:"Spoofed"})
   await guest.post("identity",{key:"9".repeat(48)})
   await guest.post("join",{code:signed.logs[0].code,name:"Lzz"})
   const players=guest.logs.find(m=>m.t==="room").players
   assert.equal(players[0].name,"Lzz");assert.match(players[1].name,/^Golfer [0-9]{7}$/)
   await signed.post("emote",{index:1})
   assert.equal(guest.logs.at(-1).name,"Lzz")
   league.record({set:{mode:"ranked",course:4},players:new Map([[1,{...make(1),sc:[1,3,3,3,3,3,3,3,3],tag:golfer.slice(0,12),name:"Old name"}]])})
   for(const player of [signed,guest])await player.post("standings",{course:4,mode:"ranked"})
   assert.ok(signed.logs.at(-1).rows.some(x=>x.name==="Lzz"))
   assert.ok(guest.logs.at(-1).rows.every(x=>/^Golfer /.test(x.name)))
   api.rooms.delete(signed.logs[0].code)
   console.log("Verified signed-in names, guest labels, emotes and own leaderboard name.")
 }
 league.close()
 console.log('Passed match, alias, Cup, payout, division, checkpoint capacity and leaderboard regressions.')
})().catch(e=>{console.error(e);process.exitCode=1})

