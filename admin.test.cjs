"use strict";
const assert=require("node:assert/strict"),{spawn}=require("node:child_process"),crypto=require("node:crypto"),path=require("node:path");
const base="http://127.0.0.1:18677";
const server=spawn(process.execPath,["server.js"],{cwd:path.join(__dirname,".."),env:{...process.env,ADMIN_USER:"Boss",HOST:"127.0.0.1",PORT:"18677",PUTT_DB:":memory:",RENDER:"",TURSO_DATABASE_URL:"",TURSO_AUTH_TOKEN:""},stdio:["ignore","pipe","inherit"]});
const post=async(url,body,cookie="")=>{
 const r=await fetch(base+url,{method:"POST",headers:{"Content-Type":"application/json",Origin:base,Cookie:cookie},body:JSON.stringify(body)});
 return {status:r.status,data:await r.json(),cookie:r.headers.get("set-cookie")?.split(";")[0]};
};
const signup=name=>post("/api/signup",{name,password:"long-password-1",guest:crypto.randomBytes(24).toString("hex")});
server.stdout.once("data",async()=>{
 try{
  const boss=await signup("Boss"),other=await signup("Player");
  const admin=m=>post("/api/admin",m,boss.cookie);
  assert.equal((await post("/api/admin",{op:"dashboard"},other.cookie)).status,403);
  assert.equal((await post("/api/admin",{op:"coins",name:"Player",amount:500})).status,403);
  assert.equal((await admin({op:"status"})).data.admin,true);
  assert.equal((await admin({op:"dashboard"})).data.accounts,2);
  assert.equal((await admin({op:"coins",name:"Player",amount:500})).data.coins,500);
  assert.equal((await admin({op:"coins",name:"Player",amount:-200})).data.coins,300);
  assert.equal((await admin({op:"coins",name:"Player",amount:-900})).status,409);
  const live=await post("/api/admin",{op:"status",stamp:0},other.cookie);
  assert.equal(live.data.wallet.coins,300);
  assert.equal((await post("/api/admin",{op:"status",stamp:live.data.stamp},other.cookie)).data.wallet,undefined);
  assert.equal((await admin({op:"mute",name:"Player",muted:true})).data.muted,true);
  assert.equal((await admin({op:"mute",name:"Player",muted:false})).data.muted,false);
  assert.equal((await admin({op:"score",name:"Player",removed:true})).status,200);
  await admin({op:"announce",text:"Restarting soon"});
  assert.equal((await post("/api/admin",{op:"status"})).data.notice.text,"Restarting soon");
  assert.deepEqual((await admin({op:"switches",closed:true,off:[1]})).data,{closed:true,off:[1]});
  assert.equal((await admin({op:"ban",name:"Boss",banned:true})).status,409);
  await admin({op:"ban",name:"Player",banned:true});
  assert.equal((await post("/api/session",{},other.cookie)).data.id,null);
  assert.equal((await post("/api/admin",{op:"status"},other.cookie)).data.banned,true);
  assert.equal((await post("/api/login",{name:"Player",password:"long-password-1"})).status,403);
  await admin({op:"ban",name:"Player",banned:false});
  assert.equal((await post("/api/login",{name:"Player",password:"long-password-1"})).status,200);
  console.log("Passed Control Room: admin only, coins, scores, announcements, switches and bans.");
 }catch(e){console.error(e);process.exitCode=1}finally{server.kill()}
});
