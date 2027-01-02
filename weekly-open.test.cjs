"use strict";
const assert=require("node:assert/strict");
const {open,draw,monday,countback}=require("../open.cjs");
async function run(storage,cloud=false){
 const query=storage.accountQuery;
 const week=Date.UTC(2034,0,2),end=week+604800000;
 assert.equal(monday(week),week);
 assert.equal(monday(end-1),week);
 assert.equal(monday(end),end);
 for(let i=0;i<100;i++){
  const picks=draw();
  assert.equal(new Set(picks).size,18);
  assert.ok(picks.every(h=>h>=0&&h<45));
  for(let k=0;k<5;k++)assert.ok(picks.filter(h=>Math.floor(h/9)===k).length>=3);
 }
 let now=week+100;
 const engine=open(query,()=>now),mirror=open(query,()=>now);
 await Promise.all([engine.ready(),mirror.ready()]);
 const who={golfer:"openplayer"};
 const add=g=>["INSERT INTO up23_users(golfer,username,salt,verifier,progress) VALUES(?,?,'x','x','{}')",[g,g]];
 await query([add(who.golfer),add("unfinished")]);
 const play=(m,account=who,service=engine)=>service.handle({week,...m},account);
 const enter={op:"enter"};
 assert.ok((await engine.handle({week,...enter},null)).error);
 const first=await play(enter);
 assert.ok(first.hole>=0&&!first.layout);
 const other=await play(enter,{golfer:"unfinished"});
 assert.equal(other.hole,first.hole);
 const shot={op:"shot",angle:0,power:.04,clock:1,spin:0,brake:0,token:first.token};
 assert.ok((await play({...shot,power:2})).error);
 assert.ok((await play({...shot,token:other.token})).error);
 // A putt taken from a saved lie must score by physics, not the submitted claim.
 const hole=require("../sim.js")().course(first.hole%9,0,Math.floor(first.hole/9),12);
 const saved={scores:[],pars:[],clock:.5,ball:{x:hole.cup.x,z:hole.cup.z+1,y:0,st:1,th:0,out:0,banks:0,sweepAt:null}};
 await query([["UPDATE up_open_entry SET state=? WHERE week=? AND golfer='unfinished'",[JSON.stringify(saved),week]]]);
 const made=await play({...shot,power:.115,token:other.token,score:1},{golfer:"unfinished"});
 assert.equal(made.score,2);assert.deepEqual(made.scores,[2]);assert.equal(made.hole,undefined);
 assert.equal((await play(enter,{golfer:"unfinished"})).scores.length,1);
 const race=await Promise.all([play(shot),play(shot,who,mirror)]);
 assert.equal(race.filter(r=>!r.error).length,1);
 const next=await play(enter,who,mirror);
 assert.equal(next.ball.st,1);
 assert.equal(next.token,race.find(r=>!r.error).token);
 assert.ok((await play(shot)).error);
 assert.equal((await play({op:"board"})).rows.length,0);
 const seen=[];
 let s=next;
 for(let i=0;i<18;i++){
   seen.push(s.hole);
   for(let j=0;j<13;j++){
     const after=await play({...shot,clock:s.clock+.001,token:s.token,score:1,scores:[1]});
     assert.ok(!after.error,after.error);
     if(after.score!==null){
      assert.equal(after.score,13);
      s=await play(enter);
      assert.equal(s.scores.length,i+1);break;
     }
     s=after;
   }
 }
 assert.equal(new Set(seen).size,18);
 assert.equal(s.hole,undefined);assert.equal(s.scores.length,18);
 assert.equal((await play({op:"board"})).rows[0].total,234);
 assert.ok((await play({...shot,token:s.token})).error);
 assert.equal(await storage.balance(who.golfer),0);
 const ops=[];
 for(let n=1;n<40;n++){
   const g="extra"+n;
   ops.push(add(g),["INSERT INTO up_open_entry(week,golfer,token,state,total,tie,finished) VALUES(?,?,'x','{}',?,'x',?)",[week,g,n+17,now]]);
 }
 await query(ops);
 const pars=Array(18).fill(4),a=Array(18).fill(3),b=a.slice();b[0]=1;b[1]=5;
 assert.ok(countback(b,pars)<countback(a,pars));
 now=end;
 await Promise.all([engine.roll(),mirror.roll()]);
 assert.ok((await play(enter)).error);
 const expected=[750,500,350,200,150,100,75];
 for(const [i,n] of [1,2,3,4,10,20,21].entries()){
   assert.equal(await storage.balance("extra"+n),expected[i]);
   assert.equal((await storage.inventory("extra"+n)).coins,expected[i]);
 }
 assert.equal(await storage.balance("unfinished"),0);
 assert.equal(await storage.balance(who.golfer),75);
 const fresh=await play({op:"board"});
 assert.equal(fresh.completed,null);assert.equal(fresh.rows.length,0);assert.equal(fresh.previous.coins,75);
 await open(query,()=>now).ready();
 assert.equal(await storage.balance("extra1"),750);
 await query([["DELETE FROM up23_users WHERE golfer LIKE 'extra%' OR golfer IN ('openplayer','unfinished')",[]]]);
 assert.equal(await storage.balance("extra1"),0);
 console.log("Passed Underground Open on "+(cloud?"simulated Turso":"SQLite")+": 18 holes, 216 strokes, device race, resume, cutoff, all seven prizes, no duplicate payments, deletion.");
}
if(require.main===module){
 process.env.PUTT_DB=":memory:";
 const league=require("../league.cjs");
 const auth=require("../accounts.cjs").open(league,()=>{});
 auth.ready().then(()=>run(league)).catch(e=>{console.error(e);process.exitCode=1}).finally(()=>league.close());
}
module.exports=run;
