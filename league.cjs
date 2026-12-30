// Local server database. Only server-completed rounds reach this table.
const {DatabaseSync}=require("node:sqlite");
const db=new DatabaseSync(process.env.PUTT_DB||(process.env.HOLE_MS?":memory:":"putt-v12.sqlite"));
db.exec("CREATE TABLE IF NOT EXISTS rounds (id INTEGER PRIMARY KEY,player TEXT,name TEXT,course INTEGER,mode TEXT,strokes INTEGER,played INTEGER);CREATE INDEX IF NOT EXISTS byScore ON rounds(course,mode,strokes)");
const insert=db.prepare("INSERT INTO rounds(player,name,course,mode,strokes,played) VALUES(?,?,?,?,?,?)");
const best=db.prepare("SELECT player,name,min(strokes) AS strokes,count(*) AS rounds FROM rounds WHERE course=? AND mode=? AND played>=? GROUP BY player ORDER BY strokes,player LIMIT 1000");
function monthStart(){let d=new Date();return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1)}
function board(course,mode,season=false){return best.all(course,mode,season?monthStart():0)}
db.exec("CREATE TABLE IF NOT EXISTS scores12(id TEXT PRIMARY KEY,profile TEXT,updated INTEGER)");
const upload=db.prepare("INSERT OR REPLACE INTO scores12 VALUES(?,?,?)");
const get=db.prepare("SELECT profile FROM scores12 WHERE id=?");
const runs=db.prepare("SELECT strokes,course FROM rounds WHERE player=? AND played>=? ORDER BY id DESC LIMIT 12");
function division(tag){
 const scores=runs.all(tag,monthStart());
 if(!scores.length)return 0;
 const delta=scores.reduce((n,r)=>n+r.strokes-[24,28,32,37][r.course],0)/scores.length;
 return delta<=-7?4:delta<=-3?3:delta<=0?2:delta<=4?1:0
}
function store(id,data){upload.run(id,data,Date.now())}
function retrieve(id){return get.get(id)?.profile}

function record(r){
 if(r.set.mode==="stroke")return;
 for(const p of r.players.values()){
  if(p.sc.some(s=>!Number.isInteger(s)||s<1||s>8)||p.sc.length!==9||p.outcomes.filter(x=>x==="holed").length!==9)continue;
  const strokes=p.sc.reduce((a,b)=>a+b,0);
  insert.run(p.tag,p.name,r.set.course,r.set.mode,strokes,Date.now())
 }
}
module.exports={board,record,store,retrieve,division};
module.exports.close=()=>db.close();
