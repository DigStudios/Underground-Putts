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
   assert.equal(r.set.course,leg%2?0:2)
   for(let h=0;h<9;h++){
     if(h>0)api.loadHole(r,h)
     for(const p of r.players.values()){p.st=3+p.id;p.outcome='holed';p.done=true}
     api.finishHole(r)
   }
   assert.equal(r.podium[0].coins,leg%2?0:25)
 }
 await a.post('lobby');assert.equal(r.set.course,0)
 a.close();assert.equal(r.host,2)
 const c=new Client();await c.post('identity',{key});await c.post('resume',{code,token:a.logs[0].token});assert.equal(c.logs[0].id,1)
 assert.deepEqual(pod('timeout',make(1,3,'timeout'),make(2,4),make(3,5)).map(x=>x.coins),[0,25,0])
 assert.deepEqual(pod('dupe',make(1,3),make(2,4,'holed','user1'),make(3,5),make(4,6)).map(x=>x.coins),[25,0,15,0])
 assert.deepEqual(pod('tie',make(1,3),make(2,3),make(3,4)).map(x=>x.coins),[20,20,0])
 assert.deepEqual(pod('tie2',make(1,3),make(2,3),make(3,3)).map(x=>x.coins),[13,13,13])
 const sql='INSERT INTO rounds(player,name,course,mode,strokes,played) VALUES(?,?,?,?,?,?)'
 league.accountQuery([[sql,['old','old',0,'ranked',22,Date.now()]]])
 league.record({set:{mode:'ranked',course:0},players:new Map([[13,make(13,3)]])})
 assert.equal(league.board(0,'ranked')[0].player,'player13')
 for(let i=0;i<1002;i++)league.accountQuery([[sql,['sample'+i,'sample'+i,0,'ranked-18',25,Date.now()]]])
 await c.post('standings',{course:0,mode:'ranked',friends:['player13']})
 assert.ok(c.logs.at(-1).rows.some(x=>x.player==='player13'&&/^Golfer /.test(x.name)))
 {
 const players=Array.from({length:13},()=>new Client());
 for(let [idx,p] of players.entries()){await p.post('identity',{key:idx.toString(16).repeat(48)});await p.post('balance');}
 const host=players[0];
 await host.post("create",{name:"Alice",public:true});
 let code=host.logs.find(x=>x.t==='joined').code,r=api.rooms.get(code);
 for(const [i,p] of players.entries())if(i){await p.post('join',{name:'Player'+i,code});await p.post('ready',{ready:true})}
 assert.equal(r.players.size,12);assert.equal(players[12].logs.at(-1).text,"Room is full");
 await host.post("start");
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
 api.limitTest(3)
 await f.post('trail',{group:0,runs:[[],[],[]]});assert.equal(f.logs.at(-1).code,"VERIFIER_BUSY")
 assert.equal(f.logs.at(-1).retryable,true)
 api.limitTest(0)
 await f.post('trail',{group:0,runs:[[],[],[]]});assert.match(f.logs.at(-1).text,/confirm/)
 league.close()
 console.log('Passed match, alias, Cup, payout, division, checkpoint capacity and leaderboard regressions.')
})().catch(e=>{console.error(e);process.exitCode=1})

