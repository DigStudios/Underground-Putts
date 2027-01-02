"use strict";
const {randomInt,randomUUID}=require("node:crypto");
const simulate=require("./sim.js");
const WEEK=604800000;
const monday=t=>Math.floor((t+259200000)/WEEK)*WEEK-259200000;
const prizes=[750,500,350,200,150,100,75];
function shuffle(a){
 for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}
 return a;
}
function draw(){
 const picks=[],pool=[];
 for(let c=0;c<5;c++){
  const map=shuffle(Array.from({length:9},(_,i)=>9*c+i));
  picks.push(...map.splice(0,3));pool.push(...map);
 }
 return shuffle(picks.concat(shuffle(pool).slice(0,3)));
}
// Lower key wins. Compare aces, eagles, birdies, back nine, then count back.
function countback(scores,pars){
 const pad=n=>String(n).padStart(2,"0");
 return [scores.filter(n=>n===1).length,...[2,1].map(d=>scores.filter((n,i)=>n>1&&pars[i]-n===d).length)]
 .map(n=>pad(18-n)).join("")+String(scores.slice(9).reduce((a,b)=>a+b,0)).padStart(3,"0")+scores.slice().reverse().map(pad).join("");
}
const schema=[
 "CREATE TABLE IF NOT EXISTS up_open_week(week INTEGER PRIMARY KEY, layout TEXT NOT NULL, closed INTEGER NOT NULL DEFAULT 0)",
 "CREATE TABLE IF NOT EXISTS up_open_entry(week INTEGER NOT NULL,golfer TEXT NOT NULL,token TEXT NOT NULL,state TEXT NOT NULL,total INTEGER,tie TEXT,finished INTEGER,PRIMARY KEY(week,golfer))",
 "CREATE INDEX IF NOT EXISTS up_open_rank ON up_open_entry(week,total,tie,finished,golfer)",
 "CREATE TRIGGER IF NOT EXISTS up_open_delete AFTER DELETE ON up23_users BEGIN DELETE FROM up_open_entry WHERE golfer=OLD.golfer; DELETE FROM up_open_award WHERE golfer=OLD.golfer; END"
];
const ranked="SELECT golfer,total,row_number() OVER (ORDER BY total,tie,finished,golfer) AS pos,count(*) OVER () AS n FROM up_open_entry WHERE week=? AND total IS NOT NULL AND NOT EXISTS(SELECT 1 FROM up_admin_dq d WHERE d.week=up_open_entry.week AND d.golfer=up_open_entry.golfer)";
const awardSQL=`WITH ranks AS (${ranked})
 INSERT OR IGNORE INTO up_open_award(week,golfer,place,coins)
 SELECT ?,golfer,pos,CASE WHEN pos=1 THEN 750 WHEN pos=2 THEN 500 WHEN pos=3 THEN 350
 WHEN pos*10<=n THEN 200 WHEN pos*4<=n THEN 150 WHEN pos*2<=n THEN 100 ELSE 75 END FROM ranks`;
function open(query,now=Date.now){
 const sql=async(s,...args)=>(await query([[s,args]]))[0];
 let weekCache,refresh,engines=[],working=0;
 async function roll(){
  const week=monday(now());
  if(weekCache?.week===week)return weekCache;
  if(refresh)return refresh;
  refresh=(async()=>{
   // The first server to create this week determines the draw for all replicas.
   await sql("INSERT OR IGNORE INTO up_open_week(week,layout) VALUES(?,?)",week,JSON.stringify(draw()));
   const past=await sql("SELECT week FROM up_open_week WHERE week<? AND closed=0",week);
   for(const old of past){
    await sql("UPDATE up_open_week SET closed=1 WHERE week=?",old.week);
   }
   // A crash between closing and paying must not leave a week unpaid.
   const unpaid=await sql("SELECT week FROM up_open_week WHERE week<? AND closed=1",week);
   for(const old of unpaid){
    await sql(awardSQL,old.week,old.week);
    await sql("UPDATE up_open_week SET closed=2 WHERE week=?",old.week);
   }
   const [row]=await sql("SELECT layout FROM up_open_week WHERE week=?",week);
   return weekCache={week,layout:JSON.parse(row.layout)};
  })();
  try{return await refresh}finally{refresh=null}
 }
 async function ready(){await query(schema.map(s=>[s,[]]));await roll()}
 const fail=error=>({error});
 async function handle(m,user){
  const {week,layout}=await roll(),g=user?.golfer;
  const base=()=>({week,now:now(),end:week+WEEK});
  if(m.op==="board"){
   const [top,entry,awards]=await query([
    [`WITH ranks AS (${ranked}) SELECT pos,total,n,r.golfer=? AS mine,u.username FROM ranks r JOIN up23_users u ON u.golfer=r.golfer WHERE pos<=100 OR r.golfer=? ORDER BY pos`,[week,g||"",g||""]],
    ["SELECT state FROM up_open_entry WHERE week=? AND golfer=?",[week,g||""]],
    ["SELECT coins,place FROM up_open_award WHERE week=? AND golfer=?",[week-WEEK,g||""]]
   ]);
   const mine=entry[0]?JSON.parse(entry[0].state):null;
   return {...base(),rows:top,prizes,previous:awards[0],completed:mine?.scores.length??null,total:mine?.scores.reduce((a,b)=>a+b,0)||0};
  }
  if(!g)return fail("Sign in to enter the Open.");
  if(m.week!==week)return fail("A new Open has started. Return to Tournaments.");
  if(m.op==="enter"){
   await sql(`INSERT OR IGNORE INTO up_open_entry(week,golfer,token,state)
    SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM up23_users WHERE golfer=?) AND EXISTS(SELECT 1 FROM up_open_week WHERE week=? AND closed=0)`,week,g,randomUUID(),JSON.stringify({scores:[],pars:[]}),g,week);
  }
  const [row]=await sql("SELECT token,state,total FROM up_open_entry WHERE week=? AND golfer=?",week,g);
  if(!row)return fail("Return to Tournaments to enter.");
  const data=JSON.parse(row.state),index=data.scores.length;
  const progress=()=>({scores:data.scores,ball:data.ball,clock:data.clock||0});
  if(m.op==="enter")return {...base(),...progress(),token:row.token,hole:layout[index]};
  if(row.total!==null||m.token!==row.token)return fail("Your round has moved on. Resume the saved round.");
  if(!["shot","wake"].includes(m.op))return fail("Unknown action.");
  if(working>=4)return fail("Server busy. Resume your saved round.");
  const {angle,power,spin,brake,clock}=m;
  if(m.op==="shot"&&(![angle,power,spin,brake,clock].every(Number.isFinite)||Math.abs(angle)>1e6||
   power<.04||power>1||Math.abs(spin)>1||brake<0||brake>1||clock<(data.clock||0)-1e-6||clock>WEEK/1000))
    return fail("Invalid shot.");
  working++;
  const engine=engines.pop()||simulate();
  try{
   const id=layout[index],h=engine.course(id%9,0,Math.floor(id/9),12);
   const ball=data.ball||{...h.tee,y:0,st:0,th:0,banks:0,out:0,done:false};
   if(m.op==="wake"){
    if(!Number.isFinite(ball.sweepAt)||!engine.wake(ball,ball.sweepAt))return fail("Resume to sync the obstacle.");
   }else{
    if(Number.isFinite(ball.sweepAt)&&clock>=ball.sweepAt)return fail("Resume to sync the obstacle.");
    engine.clock(clock);engine.hit(ball,angle,power,spin,brake);
   }
   let slices=0;
   while(ball.moving){
    if(++slices>360)return fail("Couldn’t verify the shot. Resume your round.");
    engine.step(ball,360,true);
    if(ball.moving)await new Promise(resolve=>setImmediate(resolve));
   }
   if(![ball.x,ball.y,ball.z].every(Number.isFinite))return fail("Shot unavailable.");
   let score=null;
   if(ball.done){
    score=engine.score(ball,12);
    data.scores.push(score);data.pars.push(h.par);delete data.ball;delete data.clock;
   }else{
    data.clock=engine.time();
    data.ball={x:ball.x,y:ball.y,z:ball.z,h:ball.h,st:ball.st,th:0,banks:ball.banks||0,out:ball.out||0,sweepAt:Number.isFinite(ball.sweepAt)?ball.sweepAt:null};
   }
   const end=data.scores.length===18,token=randomUUID(),stamp=now();
   if(monday(stamp)!==week)return fail("This Open has ended.");
   const total=end?data.scores.reduce((a,b)=>a+b,0):null;
   // One atomic update consumes the old token. Duplicate requests or a
   // concurrent second device cannot apply a second result to that position.
   const [,savedRows]=await query([[`UPDATE up_open_entry SET token=?,state=?,total=?,tie=?,finished=?
    WHERE week=? AND golfer=? AND token=? AND total IS NULL AND EXISTS
    (SELECT 1 FROM up_open_week WHERE week=? AND closed=0)`,[token,JSON.stringify(data),total,end?countback(data.scores,data.pars):null,end?stamp:null,week,g,row.token,week]],
    ["SELECT token FROM up_open_entry WHERE week=? AND golfer=?",[week,g]]]);
   const [saved]=savedRows;
   if(saved?.token!==token)return fail("Your round has moved on. Resume the saved round.");
   return {...base(),...progress(),token,score};
  }finally{working--;engines.push(engine)}
 }
 return {ready,roll,handle};
}
module.exports={open,draw,monday,countback,prizes};
