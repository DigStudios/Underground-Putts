"use strict";
// Control Room: actions only the ADMIN_USER account may run. Every action is checked here, on the server.
const schema=[
 "CREATE TABLE IF NOT EXISTS up_admin_ban(golfer TEXT PRIMARY KEY)",
 "CREATE TABLE IF NOT EXISTS up_admin_state(name TEXT PRIMARY KEY, value TEXT NOT NULL)",
 "CREATE TABLE IF NOT EXISTS up_admin_log(at INTEGER NOT NULL, action TEXT NOT NULL, detail TEXT NOT NULL)",
 "CREATE TRIGGER IF NOT EXISTS up_admin_delete AFTER DELETE ON up23_users BEGIN DELETE FROM up_admin_ban WHERE golfer=OLD.golfer; DELETE FROM up_admin_mute WHERE golfer=OLD.golfer; DELETE FROM up_admin_grant WHERE golfer=OLD.golfer; DELETE FROM up_admin_dq WHERE golfer=OLD.golfer; END"
];
const MAPS=5;
const switches={closed:false,off:[]};
const muted=new Set();
// Goes up whenever an account is changed, so that player's game refreshes itself.
const changed=new Map(),touch=g=>changed.set(g,Date.now());
function open(storage,auth,live,revoke){
 const rows=async(sql,...args)=>(await storage.accountQuery([[sql,args]]))[0];
 const {monday}=require("./open.cjs");
 let notice={id:0,text:"",until:0};
 async function ready(){
  await storage.accountQuery(schema.map(s=>[s,[]]));
  for(const r of await rows("SELECT name,value FROM up_admin_state"))if(r.name in switches)switches[r.name]=JSON.parse(r.value);
  for(const r of await rows("SELECT golfer FROM up_admin_mute"))muted.add(r.golfer);
 }
 const isAdmin=user=>!!user&&!!process.env.ADMIN_USER&&user.username.toLowerCase()===process.env.ADMIN_USER.trim().toLowerCase();
 const save=name=>rows("INSERT INTO up_admin_state(name,value) VALUES(?,?) ON CONFLICT(name) DO UPDATE SET value=excluded.value",name,JSON.stringify(switches[name]));
 const log=(action,detail)=>rows("INSERT INTO up_admin_log(at,action,detail) VALUES(?,?,?)",Date.now(),action,detail);
 async function player(name){
  const [u]=await rows("SELECT golfer,username FROM up23_users WHERE username=?",String(name||"").trim());
  if(!u)throw Error("No player with that username.");
  return u;
 }
 async function describe(u){
  const inv=await storage.inventory(u.golfer);
  const banned=!!(await rows("SELECT 1 FROM up_admin_ban WHERE golfer=?",u.golfer))[0];
  return {name:u.username,coins:inv.coins,balls:inv.owned,banned,muted:muted.has(u.golfer)};
 }
 const ops={
  async dashboard(){
   const [accounts]=await rows("SELECT count(*) AS n FROM up23_users");
   const entries=await rows("SELECT u.username,e.total,(SELECT 1 FROM up_admin_dq d WHERE d.week=e.week AND d.golfer=e.golfer) AS removed FROM up_open_entry e JOIN up23_users u ON u.golfer=e.golfer WHERE e.week=? ORDER BY e.total IS NULL,e.total",monday(Date.now()));
   return {...live(),accounts:accounts.n,entries,switches,log:await rows("SELECT at,action,detail FROM up_admin_log ORDER BY at DESC LIMIT 20")};
  },
  async player(m){return describe(await player(m.name))},
  async coins(m){
   const u=await player(m.name),n=m.amount;
   if(!Number.isInteger(n)||!n||Math.abs(n)>100000)throw Error("Enter a whole number up to 100000.");
   if((await storage.inventory(u.golfer)).coins+n<0)throw Error("They don't have that many coins.");
   await rows("INSERT INTO up_admin_grant(golfer,coins,at) VALUES(?,?,?)",u.golfer,n,Date.now());
   touch(u.golfer);
   await log("coins",u.username+" "+n);
   return describe(u);
  },
  async ban(m,me){
   const u=await player(m.name);
   if(u.golfer===me.golfer)throw Error("You can't ban yourself.");
   if(m.banned===true){
    await rows("INSERT OR IGNORE INTO up_admin_ban(golfer) VALUES(?)",u.golfer);
    revoke(u.golfer);
   }else await rows("DELETE FROM up_admin_ban WHERE golfer=?",u.golfer);
   await log(m.banned===true?"ban":"unban",u.username);
   return describe(u);
  },
  async mute(m,me){
   const u=await player(m.name);
   if(u.golfer===me.golfer)throw Error("You can't mute yourself.");
   await rows(m.muted===true?"INSERT OR IGNORE INTO up_admin_mute(golfer) VALUES(?)":"DELETE FROM up_admin_mute WHERE golfer=?",u.golfer);
   m.muted===true?muted.add(u.golfer):muted.delete(u.golfer);
   await log(m.muted===true?"mute":"unmute",u.username);
   return describe(u);
  },
  async score(m){
   const u=await player(m.name),week=monday(Date.now());
   await rows(m.removed===true?"INSERT OR IGNORE INTO up_admin_dq(week,golfer) VALUES(?,?)":"DELETE FROM up_admin_dq WHERE week=? AND golfer=?",week,u.golfer);
   await log(m.removed===true?"remove score":"restore score",u.username);
   return {ok:true};
  },
  async announce(m){
   const text=String(m.text||"").trim().slice(0,140);
   notice={id:Date.now(),text,until:text?Date.now()+600000:0};
   await log("announce",text||"(cleared)");
   return {ok:true};
  },
  async switches(m){
   if(typeof m.closed==="boolean"){switches.closed=m.closed;await save("closed")}
   if(Array.isArray(m.off)){
    const off=[...new Set(m.off)].filter(i=>Number.isInteger(i)&&i>=0&&i<MAPS);
    if(off.length>MAPS-2)throw Error("Leave at least two maps on.");
    switches.off=off;await save("off");
   }
   await log("switches",JSON.stringify(switches));
   return switches;
  }
 };
 async function handle(req,res){
  const reply=(code,data)=>{res.writeHead(code,{"Content-Type":"application/json","Cache-Control":"no-store"});res.end(JSON.stringify(data))};
  if(req.method!=="POST"||!auth.origin(req))return reply(403,{error:"Not allowed."});
  let size=0;const chunks=[];
  for await(const part of req){if((size+=part.length)>4000)return reply(413,{error:"Too large."});chunks.push(part)}
  let m;try{m=JSON.parse(Buffer.concat(chunks))}catch{}
  if(!m)return reply(400,{error:"Invalid request."});
  const user=await auth.session(auth.cookie(req));
  if(m.op==="status"){
   const out={admin:isAdmin(user),notice:notice.until>Date.now()?notice:null};
   const digest=auth.cookie(req);
   if(!user&&digest)out.banned=!!(await rows("SELECT 1 FROM up23_sessions s JOIN up_admin_ban b ON b.golfer=s.golfer WHERE s.digest=?",digest))[0];
   const stamp=user&&changed.get(user.golfer);
   if(stamp&&stamp!==m.stamp){out.stamp=stamp;out.wallet=await storage.inventory(user.golfer)}
   return reply(200,out);
  }
  if(!isAdmin(user))return reply(403,{error:"Not allowed."});
  if(!Object.hasOwn(ops,m.op))return reply(404,{error:"Unknown action."});
  try{reply(200,await ops[m.op](m,user))}catch(e){reply(409,{error:e.message})}
 }
 return {ready,handle(req,res){handle(req,res).catch(()=>{if(!res.headersSent)res.writeHead(503);res.end('{"error":"Try again."}')})}};
}
module.exports={open,switches,muted};
