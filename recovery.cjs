"use strict"
// Additive schema. The second trigger consumes all codes and sessions atomically
// with the password change on both SQLite and Turso.
const crypto=require("node:crypto")
const schema=[
 "CREATE TABLE IF NOT EXISTS up24_recovery (golfer TEXT PRIMARY KEY, backup TEXT, email TEXT, confirmation TEXT, confirm_until INTEGER, reset_token TEXT, reset_until INTEGER)",
 "CREATE TRIGGER IF NOT EXISTS up24_remove AFTER DELETE ON up23_users BEGIN DELETE FROM up24_recovery WHERE golfer=OLD.golfer; END",
 "CREATE TRIGGER IF NOT EXISTS up24_changed AFTER UPDATE OF verifier ON up23_users WHEN NEW.verifier<>OLD.verifier BEGIN "+
 "DELETE FROM up23_sessions WHERE golfer=OLD.golfer; "+
 "UPDATE up24_recovery SET backup=NULL,confirmation=NULL,confirm_until=NULL,reset_token=NULL,reset_until=NULL WHERE golfer=OLD.golfer; END"
]
const fingerprint=(...parts)=>crypto.createHash("sha256").update(JSON.stringify(parts)).digest("hex")
const fresh=n=>crypto.randomBytes(n).toString("hex").toUpperCase().match(/.{4}/g).join("-")
const clean=code=>typeof code==="string"&&code.length<=64?code.replace(/[\s-]/g,"").toUpperCase():""
const address=value=>typeof value==="string"&&value.length<=254&&/^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/i.test(value.trim())?value.trim().toLowerCase():""
const ttl=10*60*1000
function delivery(env=process.env,send=global.fetch){
 const key=env.RESEND_API_KEY?.trim(),from=address(env.PUTT_RECOVERY_FROM)
 if(!key||!from)return null
 return async (to,code,confirm)=>{
  const action=confirm?"verify your recovery email":"reset your password"
  const r=await send("https://api.resend.com/emails",{
    method:"POST",redirect:"error",signal:AbortSignal.timeout(9000),
    headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},
    body:JSON.stringify({from:"Underground Putt <"+from+">",to:[to],
      subject:confirm?"Verify your Underground Putt email":"Reset your Underground Putt password",
      text:"Enter this code inside Underground Putt to "+action+".\n\n"+code+"\n\nIt expires in 10 minutes. Never share it. If you did not request it, ignore this email."})
  })
  await r.body?.cancel()
  if(!r.ok)throw Error("Delivery failed")
 }
}
function open({rows,send,derive,revoke}){
 // Auto-issue only on a password-authenticated login with no current backup.
 // Replacement from account settings also requires an active session.
 const live=" AND EXISTS(SELECT 1 FROM up23_sessions WHERE digest=? AND golfer=? AND expires>?)"
 async function issue(g,verifier,digest=null){
  const code=fresh(12),token=fingerprint("saved",clean(code))
  const r=await rows("INSERT INTO up24_recovery(golfer,backup) SELECT golfer,? FROM up23_users WHERE golfer=? AND verifier=?"+
    (digest?live:"")+" ON CONFLICT(golfer) DO UPDATE SET backup=excluded.backup,reset_token=NULL,reset_until=NULL"+
    (digest?"":" WHERE up24_recovery.backup IS NULL")+" RETURNING golfer",
    token,g,verifier,...(digest?[digest,g,Date.now()]:[]))
  return r.length?code:null
 }
 async function reset(name,raw,password){
  const code=clean(raw)
  if(!/^(?:[0-9A-F]{24}|[0-9A-F]{16})$/.test(code))return false
  const salt=crypto.randomBytes(16).toString("hex")
  const verifier=(await derive(password,salt)).toString("hex")
  const [changed]=await rows("UPDATE up23_users SET salt=?,verifier=? WHERE username=? AND golfer IN "+
    "(SELECT golfer FROM up24_recovery WHERE backup=? OR (reset_token=? AND reset_until>?)) RETURNING golfer",
    salt,verifier,name,fingerprint("saved",code),fingerprint("reset",code),Date.now())
  if(!changed)return false
  revoke(null,changed.golfer)
  return true
 }
 async function request(name,email){
  const code=fresh(8)
  const r=await rows("UPDATE up24_recovery SET reset_token=?,reset_until=? WHERE email=? AND golfer=(SELECT golfer FROM up23_users WHERE username=?) AND (reset_until IS NULL OR reset_until<=?) RETURNING golfer",
    fingerprint("reset",clean(code)),Date.now()+ttl,email,name,Date.now()+ttl-60000)
  if(r.length)await send(email,code,false)
 }
 async function start(g,digest,email){
  const code=fresh(8),token=fingerprint("verify",digest,email,clean(code))
  const r=await rows("INSERT INTO up24_recovery(golfer,confirmation,confirm_until) SELECT golfer,?,? FROM up23_sessions WHERE digest=? AND golfer=? AND expires>? ON CONFLICT(golfer) DO UPDATE SET confirmation=excluded.confirmation,confirm_until=excluded.confirm_until RETURNING golfer",token,Date.now()+ttl,digest,g,Date.now())
  if(!r.length)return false
  await send(email,code,true)
  return true
 }
 async function confirm(g,digest,email,raw){
  const token=fingerprint("verify",digest,email,clean(raw))
  const r=await rows("UPDATE up24_recovery SET email=?,confirmation=NULL,confirm_until=NULL,reset_token=NULL,reset_until=NULL WHERE golfer=? AND confirmation=? AND confirm_until>?"+live+" RETURNING golfer",email,g,token,Date.now(),digest,g,Date.now())
  return !!r.length
 }
 async function remove(g,digest){
  return !!(await rows("UPDATE up24_recovery SET email=NULL,confirmation=NULL,confirm_until=NULL,reset_token=NULL,reset_until=NULL WHERE golfer=?"+live+" RETURNING golfer",g,digest,g,Date.now())).length
 }
 return {issue,reset,request,start,confirm,remove}
}
module.exports={schema,open,delivery,address}
