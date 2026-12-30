const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const client=vm.runInNewContext(fs.readFileSync('31-simulation.js','utf8')+';previewSim',{Math}),server=require('./sim')();
let shots=0,par=[0,0,0,0];
for(let c=0;c<4;c++)for(let i=0;i<9;i++){
 for(const [a,b,t,spin,brake] of [[0,.04,0],[0,.12,.3],[-.12,.5,.7],[.18,.8,1.5],[0,1,2.4],[.2,.72,.5,.8,.5],[-.4,.85,1,-1,1]]){
  const results=[client,server].map(s=>{
   const h=s.course(i,0,c);if(b===1&&s===server)par[c]+=h.par;
   const p={x:0,y:0,z:0,st:0};s.hit(p,a,b,spin,brake);
   for(let j=0;j<1500&&p.moving;j++){s.clock(t+j/60);s.step(p)}
   assert.ok(!p.moving&&Number.isFinite(p.x+p.y+p.z));return [p.x,p.z,p.st,p.outcome,p.lastHazard]
  });
  assert.deepEqual(results[0],results[1]);shots++;
 }
}
assert.deepEqual(par,[24,28,32,37]);
console.log("Exact planner/server agreement on",shots,"shots, course pars",par);
const dbPath=require("path").join(require('os').tmpdir(),'putt-test-'+process.pid+'.sqlite');
process.env.PUTT_DB=dbPath;
try{
 const db=require('./league.cjs');
 const r={set:{course:1,mode:"ranked"},players:new Map([[1,{tag:"gold",name:"Player",sc:Array(9).fill(2),outcomes:Array(9).fill("holed")}]])};
 db.record(r);r.players.get(1).sc[1]=4;db.record(r);
 const result=require("child_process").execFileSync(process.execPath,["-e","console.log(JSON.stringify(require('./league.cjs').board(1,'ranked')))"],{encoding:"utf8"});
 const rows=JSON.parse(result);assert.equal(rows[0].strokes,18);assert.equal(rows[0].rounds,2);
 console.log("Leaderboard survived a second process and retained the best score")
}finally{require("./league.cjs").close();if(fs.existsSync(dbPath))fs.unlinkSync(dbPath)}
