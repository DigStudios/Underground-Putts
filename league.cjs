// Local server database. Only server-completed rounds reach this table.
const {DatabaseSync}=require("node:sqlite");
const db=new DatabaseSync(process.env.PUTT_DB||(process.env.HOLE_MS?":memory:":"putt-v10.sqlite"));
db.exec("CREATE TABLE IF NOT EXISTS rounds (id INTEGER PRIMARY KEY,player TEXT,name TEXT,course INTEGER,mode TEXT,strokes INTEGER,played INTEGER);CREATE INDEX IF NOT EXISTS byScore ON rounds(course,mode,strokes)");
const insert=db.prepare("INSERT INTO rounds(player,name,course,mode,strokes,played) VALUES(?,?,?,?,?,?)");
const best=db.prepare("SELECT player,name,min(strokes) AS strokes,count(*) AS rounds FROM rounds WHERE course=? AND mode=? GROUP BY player ORDER BY strokes,player LIMIT 1000");
function board(course,mode){return best.all(course,mode)}
function record(r){
 if(r.set.mode==="stroke")return;
 for(const p of r.players.values()){
  if(p.sc.length!==9||p.outcomes.filter(x=>x==="holed").length!==9)continue;
  const strokes=p.sc.reduce((a,b)=>a+b,0);
  insert.run(p.tag,p.name,r.set.course,r.set.mode,strokes,Date.now())
 }
}
module.exports={board,record};
module.exports.close=()=>db.close();
