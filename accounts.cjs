"use strict";
const crypto=require("node:crypto");
const scrypt=require("node:util").promisify(crypto.scrypt);
const hash=s=>crypto.createHash("sha256").update(s).digest("hex");
const random=n=>crypto.randomBytes(n).toString("hex");
const derive=(password,salt)=>scrypt(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024});
const life=14*24*3600;
const schema=[
 "CREATE TABLE IF NOT EXISTS up23_users (golfer TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL COLLATE NOCASE, salt TEXT NOT NULL, verifier TEXT NOT NULL, progress TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 0)",
 "CREATE TABLE IF NOT EXISTS up23_sessions (digest TEXT PRIMARY KEY, golfer TEXT NOT NULL, expires INTEGER NOT NULL)",
 "CREATE INDEX IF NOT EXISTS up23_expiry ON up23_sessions(expires)"
];
function origin(req){
 const site=req.headers.origin;
 if(!site||site==="null")return false;
 try{
  const u=new URL(site);
  return u.host===req.headers.host&&(u.protocol==="https:"||u.protocol==="http:"&&["localhost","127.0.0.1","[::1]"].includes(u.hostname));
 }catch{return false}
}
function cookie(req){
 const token=(req.headers.cookie||"").match(/(?:^|;\s*)putt23=([0-9a-f]{64})(?:;|$)/)?.[1];
 return token?hash(token):null;
}
const idFor=g=>"member."+g.slice(0,24);
function combine(a,b){
 const progress={trail:[],best:{}};
 for(const data of [a,b]){
  if(!data)continue;
  if(Array.isArray(data.trail))for(const [i,row] of data.trail.slice(0,72).entries()){
   if(!Array.isArray(row)||!Number.isInteger(row[0])||row[0]<1||row[0]>8)break;
   const prev=progress.trail[i];
   if(!prev||prev[0]>row[0]||prev[0]===row[0]&&!prev[1])progress.trail[i]=[row[0],Array.isArray(row[1])?row[1]:null];
  }
  for(const [key,v] of Object.entries(data.best||{}))if(/^[0-4]\.[0-8]$/.test(key)&&Number.isInteger(v)&&v>0&&v<=12)
    progress.best[key]=Math.min(progress.best[key]||13,v);
 }
 const text=JSON.stringify(progress);
 if(Buffer.byteLength(text)>110000)throw Error("profile too large");
 return text;
}
function open(storage,revoke){
 const query=storage.accountQuery;
 const rows=async(sql,...args)=>(await query([[sql,args]]))[0];
 const ready=()=>query(schema.map(sql=>[sql,[]]));
 const session=async digest=>digest?(await rows("SELECT u.golfer,username,progress,rev,expires FROM up23_sessions s JOIN up23_users u ON s.golfer=u.golfer WHERE digest=? AND expires>?",digest,Date.now()))[0]:null;
 const claimed=async g=>!!(await rows("SELECT 1 FROM up23_users WHERE golfer=?",g))[0];
 const limits=new Map();
 function excess(key,limit){
  const now=Date.now();
  if(limits.size>8000){for(const [k,v] of limits)if(v.end<=now)limits.delete(k);if(limits.size>8000)return true}
  let v=limits.get(key);
  if(!v||v.end<=now)limits.set(key,v={n:0,end:now+600000});
  return ++v.n>limit;
 }
 let busy=0;
 async function handle(req,res){
  res.setHeader("Content-Type","application/json");
  res.setHeader("Cache-Control","no-store");
  const reply=(code,data)=>{res.writeHead(code);res.end(JSON.stringify(data))};
  const fail=(code,error)=>reply(code,{error});
  if(req.method!=="POST"||!origin(req)||req.headers["content-type"]?.split(";")[0]!=="application/json")return fail(403,"Open the game on its secure website.");
  const setCookie=value=>res.setHeader("Set-Cookie","putt23="+value+"; Path=/; HttpOnly; SameSite=Strict; Max-Age="+(value?life:0)+(req.headers.origin.startsWith("https:")?"; Secure":""));
  const action=req.url.slice(5);
  let size=0,chunks=[],m;
  for await(const part of req){
   if((size+=part.length)>128000)return fail(413,"Account request too large.");
   chunks.push(part);
  }
  try{m=JSON.parse(Buffer.concat(chunks))}catch{}
  if(!m||typeof m!=="object")return fail(400,"Invalid request.");
  const digest=cookie(req);
  if(action==="logout"){
   if(digest){await rows("DELETE FROM up23_sessions WHERE digest=?",digest);revoke(digest)}
   setCookie("");return reply(200,{ok:true});
  }
  async function result(user){
   const inv=await storage.inventory(user.golfer);
   return reply(200,{name:user.username,id:idFor(user.golfer),progress:JSON.parse(user.progress),...inv});
  }
  if(action==="session"||action==="save"){
   let user=await session(digest);
   if(action==="session")return user?result(user):reply(200,{id:null});
   for(let n=0;n<4;n++){
    if(!user||m.id!==idFor(user.golfer))return fail(401,"Log in again to sync this golfer.");
    const progress=combine(JSON.parse(user.progress),m.progress);
    if(user.progress===progress||(await rows("UPDATE up23_users SET progress=?,rev=rev+1 WHERE golfer=? AND rev=? RETURNING rev",progress,user.golfer,user.rev)).length)
      return reply(200,{ok:true});
    user=await session(digest);
   }
   return fail(409,"Please sync again.");
  }
  if(!["login","signup"].includes(action))return fail(404,"Unknown action.");
  const name=typeof m.name==="string"?m.name.trim():"",pass=m.password;
  if(!/^[A-Za-z0-9_]{3,14}$/.test(name))return fail(400,"Use 3–14 letters, numbers or underscores.");
  if(typeof pass!=="string"||[...pass].length<15||[...pass].length>128||!pass.trim())return fail(400,"Use a password of 15–128 characters.");
  const source=process.env.RENDER?req.headers["x-forwarded-for"]?.split(",").at(-1)?.trim():null;
  if(excess("ip:"+(source||req.socket.remoteAddress),45)||excess("user:"+name.toLowerCase(),10)||busy>=3)return fail(429,"Too many attempts. Try again later.");
  let user;
  busy++;
  try{
   if(action==="signup"){
    if(typeof m.guest!=="string"||!/^[0-9a-f]{48}$/.test(m.guest))return fail(400,"Guest golfer missing.");
    const golfer=hash(m.guest),salt=random(16),verifier=(await derive(pass,salt)).toString("hex");
    const old=await storage.savedProfile(golfer);
    let saved;try{saved=JSON.parse(old)}catch{}
    const progress=combine(saved,m.progress);
    const [row]=await rows("INSERT INTO up23_users(golfer,username,salt,verifier,progress) VALUES(?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING golfer,username,progress",golfer,name,salt,verifier,progress);
    if(!row)return fail(409,"That username or golfer is already registered. Try another name or log in.");
    user=row;revoke(null,golfer);
   }else{
    [user]=await rows("SELECT golfer,username,salt,verifier,progress FROM up23_users WHERE username=?",name);
    const proof=await derive(pass,user?.salt||random(16));
    if(!user||!crypto.timingSafeEqual(proof,Buffer.from(user.verifier,"hex")))return fail(401,"Incorrect username or password.");
   }
  }finally{busy--}
  const token=random(32);
  await query([["DELETE FROM up23_sessions WHERE expires<=? OR digest=?",[Date.now(),digest]],["INSERT INTO up23_sessions VALUES(?,?,?)",[hash(token),user.golfer,Date.now()+life*1000]]]);
  if(digest)revoke(digest);
  setCookie(token);return result(user);
 }
 return {ready,session,claimed,origin,cookie,idFor,handle(req,res){handle(req,res).catch(()=>{if(!res.headersSent)res.writeHead(503);res.end(JSON.stringify({error:"Unable to reach account storage. Try again."}))})}};
}
module.exports={open};
