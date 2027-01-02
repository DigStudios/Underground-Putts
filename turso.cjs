"use strict";
// Server-only Turso SQL-over-HTTP adapter. Only constant SQL and typed parameters
// cross this boundary. Never include connection details or raw SQL errors in logs.
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function config(env=process.env){
  const address=env.TURSO_DATABASE_URL?.trim(), token=env.TURSO_AUTH_TOKEN?.trim();
  if(!address&&!token&&!env.RENDER&&!env.RENDER_SERVICE_ID)return null;
  if(!address||!token)throw Error("Set both TURSO_DATABASE_URL and TURSO_AUTH_TOKEN on the Render service.");
  let url;
  try{url=new URL(address.replace(/^(?:libsql|turso):\/\//i,"https://"))}catch{}
  if(!url||url.protocol!=="https:"||!url.hostname.endsWith(".turso.io")||url.username||url.password||url.port||url.search||url.hash||url.pathname!=="/")
    throw Error("Use the Turso database URL ending in .turso.io, without a token or API path.");
  if(/\s/.test(token))throw Error("Copy only the value of the Turso database token.");
  return {endpoint:url.origin+"/v2/pipeline",token};
}
function bind(v){
  if(v===null)return {type:"null"};
  if(typeof v==="string")return {type:"text",value:v};
  if(Number.isSafeInteger(v))return {type:"integer",value:String(v)};
  throw Error("Invalid SQL parameter");
}
function decode(v){
  if(v.type==="null")return null;
  if(v.type==="text")return v.value;
  if(v.type==="integer"&&Number.isSafeInteger(+v.value))return Number(v.value);
  throw Error("Unexpected database value");
}
const shopStore=require("./shop-store.cjs");
const schema=[...shopStore.schema,
  `CREATE TABLE IF NOT EXISTS up12_profiles (
    golfer TEXT PRIMARY KEY, profile TEXT NOT NULL, updated INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS up12_results (
    entry TEXT PRIMARY KEY, event TEXT NOT NULL, golfer TEXT, coins INTEGER NOT NULL,
    place INTEGER, player TEXT, name TEXT, course INTEGER, mode TEXT, strokes INTEGER,
    played INTEGER NOT NULL, UNIQUE(golfer,event))`,
  "CREATE INDEX IF NOT EXISTS up12_board ON up12_results(course,mode,played)",
  "CREATE INDEX IF NOT EXISTS up12_div ON up12_results(player,played)",
  // Exercise write access on each restart even if the tables exist already.
  "INSERT INTO up12_profiles(golfer,profile,updated) SELECT '', '', 0 WHERE 0",
  "SELECT entry,event,golfer,coins,place,player,name,course,mode,strokes,played FROM up12_results LIMIT 0"
];
function open({endpoint,token}){
  let lastOK=0,lastFailure=0;
  async function request(queries){
    const requests=queries.map(([sql,args=[]])=>({type:"execute",stmt:{sql,args:args.map(bind)}}));
    requests.push({type:"close"});
    let resp;
    try{
      resp=await fetch(endpoint,{method:"POST",redirect:"error",signal:AbortSignal.timeout(7000),
        headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},
        body:JSON.stringify({requests})});
    }catch{throw Error("Turso connection unavailable. Check the database URL and network.")}
    if(!resp.ok){
      await resp.body?.cancel();
      throw Error("Turso HTTP "+resp.status+([401,403].includes(resp.status)?". Check the database token and its permissions.":""));
    }
    const data=await resp.json().catch(()=>null);
    if(!Array.isArray(data?.results)||data.results.length<queries.length)throw Error("Incomplete Turso response");
    return queries.map((_,i)=>{
      const result=data.results[i];
      if(result.type!=="ok"||result.response?.type!=="execute")throw Error("Turso rejected statement "+(i+1)+". Check schema and read/write access.");
      const {cols,rows}=result.response.result;
      return rows.map(row=>Object.fromEntries(cols.map((col,j)=>[col.name,decode(row[j])])));
    });
  }
  async function query(queries,attempts=2){
    for(let attempt=1;;attempt++){
      try{const result=await request(queries);lastOK=Date.now();return result}
      catch(e){
        lastFailure=Date.now();
        if(attempt>=attempts||/rejected|HTTP 40[0134]/.test(e.message))throw e;
        await sleep(300*attempt);
      }
    }
  }
  const ready=()=>query(schema.map(sql=>[sql]),3);
  const shop=shopStore.shop("up12_results",query),balanceSQL=shop.balanceSQL;
  async function balance(account){
    if(!account)return 0;
    return (await query([[balanceSQL,[account,account]]]))[0][0].coins;
  }
  async function profile(account){
    const [data,money]=await query([["SELECT profile FROM up12_profiles WHERE golfer=?",[account]],shop.read(account)]);
    return {data:data[0]?.profile??null,...shop.decode(money[0])};
  }
  async function store(account,data,now=Date.now()){
    await query([[`INSERT INTO up12_profiles (golfer,profile,updated) VALUES(?,?,?)
      ON CONFLICT(golfer) DO UPDATE SET profile=excluded.profile,updated=excluded.updated
      WHERE excluded.updated>=up12_profiles.updated`,[account,data,now]]]);
  }
  function month(){const d=new Date();return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1)}
  async function board(){
    const [rows]=await query([[`SELECT player,name,sum(strokes) AS aces FROM up12_results
      WHERE mode='ace' AND player IS NOT NULL GROUP BY player ORDER BY aces DESC,player LIMIT 50`]]);
    return rows;
  }
  async function division(tag){
    const [scores]=await query([["SELECT strokes,course,mode FROM up12_results WHERE player=? AND played>=? AND strokes IS NOT NULL AND mode<>'ace' ORDER BY played DESC,rowid DESC LIMIT 12",[tag,month()]]]);
    if(!scores.length)return 0;
    const delta=scores.reduce((n,r)=>n+r.strokes-(r.mode?.endsWith("-18")?[40,46,46,51,41]:[24,28,32,37,29])[r.course],0)/scores.length;
    return delta<=-7?4:delta<=-3?3:delta<=0?2:delta<=4?1:0;
  }
  // A single multi-row statement commits the entire match. Stable primary keys
  // make a lost response safe to retry without paying twice or reposting scores.
  async function write(rows){
    if(!rows.length)return;
    const values=rows.map(()=>"(?,?,?,?,?,?,?,?,?,?,?)").join(",");
    await query([[`INSERT INTO up12_results
      (entry,event,golfer,coins,place,player,name,course,mode,strokes,played)
      VALUES ${values} ON CONFLICT DO NOTHING`,rows.flat()]],3);
  }
  function snapshot(r,podium){
    const rows=[],played=Date.now();
    for(const p of r.players.values()){
      const award=podium.find(row=>row.id===p.id);
      const ranked=r.set.mode!=="stroke"&&p.sc.length===9&&p.sc.every(n=>Number.isInteger(n)&&n>=1&&n<=12)&&p.outcomes.filter(o=>o==="holed").length===9;
      const aces=r.set.mode==="stroke"?0:p.sc.filter((s,i)=>s===1&&p.outcomes[i]==="holed").length;
      if(aces)rows.push([r.coinEvent+"-"+(r.set.leg||0)+"-"+p.id+"-ace",r.coinEvent,
        null,0,null,p.tag,p.name,r.set.course,"ace",aces,played]);
      if(!ranked&&!award.coins)continue;
      rows.push([r.coinEvent+"-"+(r.set.leg||0)+"-"+p.id,r.coinEvent,
        award.coins?p.account:null,award.coins,award.prizePlace??award.place,ranked?p.tag:null,ranked?p.name:null,
        ranked?r.set.course:null,ranked?r.set.mode+"-18":null,ranked?p.sc.reduce((n,v)=>n+v,0):null,played]);
    }
    return rows;
  }
  function status(){return {storage:"turso",connected:lastOK>0&&lastOK>=lastFailure,lastSuccess:lastOK?new Date(lastOK).toISOString():null}}
  async function hasTrail(id,event){
    const rows=await query([["SELECT 1 AS paid FROM up12_results WHERE golfer=? AND event=?",[id,event]]]);
    return rows[0].length>0;
  }
  const awardTrail=(id,event)=>write([[event+"-"+id,event,id,25,1,null,null,null,null,null,Date.now()]]);
  return {accountQuery:query,savedProfile:async id=>(await profile(id)).data,hasTrail,awardTrail,inventory:shop.inventory,ready,balance,profile,store,board,division,snapshot,write,status};
}
module.exports={open,config};

// Only for an explicit, offline migration from a trusted SQLite snapshot.
// Preserve receipts, accounts and equipment. Deliberately require fresh logins.
async function importCopy(remote,filename){
  const {DatabaseSync}=require("node:sqlite");
  const db=new DatabaseSync(filename,{readOnly:true});
  const has=name=>db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(name);
  const rows=table=>db.prepare("SELECT * FROM "+table).iterate();
  let count=0;
  try{
    if(!has("rounds")&&!has("scores12")&&!has("podium_credits")&&!has("up23_users"))throw Error("Expected a game database");
    await require("./accounts.cjs").open(remote,()=>{}).ready();
    if(has("up23_users"))for(const u of rows("up23_users")){
      const [found]=await remote.accountQuery([["SELECT golfer,username,verifier,progress FROM up23_users WHERE golfer=? OR username=?",[u.golfer,u.username]]]);
      if(found.some(r=>r.golfer!==u.golfer||r.username!==u.username||r.verifier!==u.verifier||r.progress!==u.progress))
        throw Error("Account conflict. Import to an empty staging database and reconcile before switching servers.");
    }
    const batch=[];
    for(const table of ["rounds","podium_credits","scores12"]){
      if(!has(table))continue;
      for(const row of rows(table)){
        if(table==="scores12")await remote.store(row.id,row.profile,row.updated);
        else if(table==="rounds")batch.push(["old-rank-"+row.id+"-"+row.player+"-"+row.played,"old-"+row.id,null,0,null,row.player,row.name,row.course,row.mode,row.strokes,row.played]);
        else batch.push(["old-credit-"+row.golfer+"-"+row.event,row.event,row.golfer,row.coins,row.place,null,null,null,null,null,row.played]);
        if(batch.length>=32){await remote.write(batch);batch.length=0}
        count++;
      }
      if(batch.length){await remote.write(batch);batch.length=0}
    }
    for(const [table,fields] of Object.entries({
      up23_users:"golfer,username,salt,verifier,progress,rev",
      up24_recovery:"golfer,backup,email",
      up12_balls:"golfer,skin,price",up12_anime_balls:"golfer,skin,price",up12_equipped:"golfer,skin"
    })){
      if(!has(table))continue;
      const cols=fields.split(",");
      const sql="INSERT INTO "+table+" ("+fields+") VALUES ("+cols.map(()=>"?").join(",")+") ON CONFLICT DO NOTHING";
      for(const row of rows(table)){
        await remote.accountQuery([[sql,cols.map(k=>row[k])]]);
        count++;
      }
    }
    return count;
  }finally{db.close()}
}
module.exports.importCopy=importCopy;


if(require.main===module){
  (async()=>{
    const settings=config();
    if(!settings)throw Error("Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in the environment.");
    const remote=open(settings);
    if(process.argv[2]==="import"&&process.argv[3]){
      await remote.ready();console.log("Checked",await importCopy(remote,process.argv[3]),"records. Verify the staging copy before cutover.");
    }else if(process.argv[2]==="check"){
      await remote.ready();console.log("Turso schema and connection verified.");
    }else throw Error("Use node turso.cjs check or node turso.cjs import PATH_TO_BACKUP");
  })().catch(e=>{console.error("Turso operation failed.",e.message);process.exitCode=1});
}

