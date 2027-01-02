// Local server database. Only server-completed rounds reach this table.
const {DatabaseSync}=require("node:sqlite");
const db=new DatabaseSync(process.env.PUTT_DB||(process.env.HOLE_MS?":memory:":"putt-v12.sqlite"));
db.exec("CREATE TABLE IF NOT EXISTS rounds (id INTEGER PRIMARY KEY,player TEXT,name TEXT,course INTEGER,mode TEXT,strokes INTEGER,played INTEGER);CREATE INDEX IF NOT EXISTS byScore ON rounds(course,mode,strokes)");
const insert=db.prepare("INSERT INTO rounds(player,name,course,mode,strokes,played) VALUES(?,?,?,?,?,?)");
function monthStart(){let d=new Date();return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1)}
// Keep legacy layouts in history and division calculations. Raw stroke
// leaderboards compare only the current layout, within the requested scope.
function board(course,mode,season=false,tags=null){
 const filter=tags?" AND player IN ("+tags.map(()=>"?").join(",")+")":"";
 return db.prepare(`SELECT player,name,min(strokes) AS strokes,count(*) AS rounds FROM rounds
   WHERE course=? AND mode=? AND played>=? AND strokes IS NOT NULL${filter}
   GROUP BY player ORDER BY strokes,player LIMIT 50`).all(course,mode+"-18",season?monthStart():0,...(tags||[]));
}
db.exec("CREATE TABLE IF NOT EXISTS scores12(id TEXT PRIMARY KEY,profile TEXT,updated INTEGER)");
const upload=db.prepare("INSERT OR REPLACE INTO scores12 VALUES(?,?,?)");
const get=db.prepare("SELECT profile FROM scores12 WHERE id=?");
const runs=db.prepare("SELECT strokes,course,mode FROM rounds WHERE player=? AND played>=? ORDER BY id DESC LIMIT 12");
function division(tag){
 const scores=runs.all(tag,monthStart());
 if(!scores.length)return 0;
 const delta=scores.reduce((n,r)=>n+r.strokes-(r.mode?.endsWith("-18")?[40,46,46,51,41]:[24,28,32,37,29])[r.course],0)/scores.length;
 return delta<=-7?4:delta<=-3?3:delta<=0?2:delta<=4?1:0
}
function store(id,data){upload.run(id,data,Date.now())}
function retrieve(id){return get.get(id)?.profile}

function record(r){
 if(r.set.mode==="stroke")return;
 for(const p of r.players.values()){
  if(p.sc.some(s=>!Number.isInteger(s)||s<1||s>8)||p.sc.length!==9||p.outcomes.filter(x=>x==="holed").length!==9)continue;
  const strokes=p.sc.reduce((a,b)=>a+b,0);
  insert.run(p.tag,p.name,r.set.course,r.set.mode+"-18",strokes,Date.now())
 }
}
module.exports={board,record,store,retrieve,division};
module.exports.close=()=>db.close();

// Immutable credits. The WebSocket client can request its own total, never set it.
db.exec(`CREATE TABLE IF NOT EXISTS podium_credits(
  golfer TEXT NOT NULL, event TEXT NOT NULL, coins INTEGER NOT NULL CHECK(coins BETWEEN 1 AND 35),
  place INTEGER NOT NULL CHECK(place BETWEEN 1 AND 3), played INTEGER NOT NULL,
  PRIMARY KEY(golfer,event)
) WITHOUT ROWID`);
const shopStore=require("./shop-store.cjs");
for(const sql of shopStore.schema)db.exec(sql);
const shop=shopStore.shop("podium_credits",ops=>ops.map(([sql,args])=>db.prepare(sql).all(...args)));
module.exports.inventory=shop.inventory;
const totalCoins=db.prepare(shop.balanceSQL);
const credit=db.prepare("INSERT INTO podium_credits VALUES(?,?,?,?,?) ON CONFLICT(golfer,event) DO NOTHING");
// Older SQLite ledgers cap each row at 25. Keep old receipts intact and
// write any excess under a separate unique key in the same transaction.
const legacyCap=/coins\s+BETWEEN\s+1\s+AND\s+25\b/i.test(db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='podium_credits'").get().sql);
function payPodium(account,event,coins,place){
 const played=Date.now(),base=legacyCap?Math.min(25,coins):coins;
 const {changes}=credit.run(account,event,base,place,played);
 if(changes&&coins>base)credit.run(account,"podium-extra-"+event,coins-base,place,played);
}
function balance(account){return account ? totalCoins.get(account,account).coins : 0}
function completed(p){
  return p.outcomes.length===9 && p.sc.length===9 && p.outcomes.every(o=>o==="holed"||o==="limit");
}
function podium(r,writeLocal=true){
  const cup=r.set.mode==="cup", halfway=cup&&r.leg===1;
  const players=[...r.players.values()];
  if(halfway)for(const p of players)p.firstComplete=completed(p);
  const score=p=>cup?p.series:p.sc.reduce((a,b)=>a+b,0);
  players.sort((a,b)=>score(a)-score(b));
  // Keep the result fixed even when a golfer leaves the results screen.
  const rows=players.map(p=>({id:p.id,name:p.name,score:score(p),place:players.findIndex(q=>score(q)===score(p))+1,coins:0}));
  if(halfway||(!r.public&&!r.match))return rows;
  const eligible=p=>p.account&&completed(p)&&(!cup||p.firstComplete);
  // Award by eligible position, retaining the full scorecard and raw places.
  // Players are sorted, so the first eligible result per golfer is their best.
  const accounts=new Set(),finalists=[];
  for(const [i,p] of players.entries()){
    if(!eligible(p)||accounts.has(p.account))continue;
    accounts.add(p.account);
    finalists.push({p,row:rows[i]});
  }
  const prizes=shopStore.podiumPrizes.slice(0,Math.max(0,finalists.length-1));
  if(!prizes.length)return rows;
  if(writeLocal)db.exec("BEGIN IMMEDIATE");
  try{
    for(let i=0;i<prizes.length;){
      let end=i+1;
      while(end<finalists.length&&finalists[end].row.score===finalists[i].row.score)end++;
      const share=Math.floor(prizes.slice(i,end).reduce((a,b)=>a+b,0)/(end-i));
      for(let j=i;j<end&&share;j++){
        const {p,row}=finalists[j];
        row.prizePlace=i+1;
        row.coins=share;
        if(writeLocal)payPodium(p.account,r.coinEvent,share,row.prizePlace);
      }
      i=end;
    }
    if(writeLocal)db.exec("COMMIT");
  }catch(e){if(writeLocal)db.exec("ROLLBACK");throw e}
  return rows;
}
module.exports.podium=podium;
module.exports.balance=balance;


const trailCredit=db.prepare("SELECT 1 FROM podium_credits WHERE golfer=? AND event=?");
module.exports.hasTrail=(id,event)=>!!trailCredit.get(id,event);
module.exports.awardTrail=(id,event)=>credit.run(id,event,25,1,Date.now());

module.exports.accountQuery=ops=>ops.map(([sql,args=[]])=>db.prepare(sql).all(...args));
module.exports.savedProfile=retrieve;
