"use strict"
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict")
const {execFileSync}=require("node:child_process")
const root=path.resolve(__dirname,"..")
const file=f=>path.join(root,f),read=f=>fs.readFileSync(file(f),"utf8")
const project="ios/UndergroundPutt.xcodeproj/project.pbxproj"
const {validate,bundle}=require("../ios/bundle.cjs")
function publicConfig(input){
 const origin=validate(input),u=new URL(origin)
 if(!u.hostname.includes(".")||/(^|\.)(localhost|local|internal|test|invalid|example|example\.(com|org|net))$/.test(u.hostname)||require("node:net").isIP(u.hostname))
   throw Error("Enter the real public game domain, including https://, without any path.")
 if(/^(?:example\.(?:com|net|org)|.*\.invalid)$/i.test(input.supportEmail.split("@")[1]))throw Error("Use a monitored support address.")
 return {origin,publisher:input.publisher.trim(),supportEmail:input.supportEmail.trim()}
}
function settings(){
 const p=read(project)
 const get=k=>p.match(new RegExp(k+" = ([^;]+);"))?.[1]||""
 return {id:get("PRODUCT_BUNDLE_IDENTIFIER"),build:get("CURRENT_PROJECT_VERSION"),version:get("MARKETING_VERSION")}
}
function checkID(id,build){
 if(!/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(id)||/^com\.example\./i.test(id))throw Error("Enter your explicit registered Bundle ID.")
 if(!/^[1-9]\d{0,3}(?:\.\d{1,2}){0,2}$/.test(build))throw Error("Enter a positive Apple build number, such as 1 or 2.")
}
function configure(input,id,build){
 const conf=publicConfig(input)
 checkID(id,build)
 const p=read(project).replace(/PRODUCT_BUNDLE_IDENTIFIER = [^;]+;/g,"PRODUCT_BUNDLE_IDENTIFIER = "+id+";")
                      .replace(/CURRENT_PROJECT_VERSION = [^;]+;/g,"CURRENT_PROJECT_VERSION = "+build+";")
 assert.ok(p.includes("PRODUCT_BUNDLE_IDENTIFIER = "+id+";"))
 fs.writeFileSync(file("release.json"),JSON.stringify(conf,null,2)+"\n")
 fs.writeFileSync(file(project),p)
 execFileSync(process.execPath,["ios/bundle.cjs"],{cwd:root,stdio:"inherit"})
 if(fs.existsSync(file("codemagic.yaml")))console.log("If using a cloud Mac, confirm its Bundle ID before building.")
}
async function setup(webOnly=false){
 const rl=require("node:readline/promises").createInterface({input:process.stdin,output:process.stdout})
 const ask=async(label,value)=>(await rl.question(label+(value?" ["+value+"]":"")+" > ")).trim()||value
 try{
  console.log("Public details only. Never type passwords, signing keys or database tokens here.")
  const c=JSON.parse(read("release.json")),s=settings()
  const origin=await ask("Public HTTPS game origin",c.origin)
  const publisher=await ask("Publisher name shown in the policy",c.publisher)
  const supportEmail=await ask("Public support email",c.supportEmail)
  if(webOnly){
   const conf=publicConfig({origin,publisher,supportEmail})
   console.log(conf)
   if((await ask("Save public details and build the local web pages? Type YES",""))!=="YES")return console.log("No changes.")
   fs.writeFileSync(file("release.json"),JSON.stringify(conf,null,2)+"\n")
   execFileSync(process.execPath,["build-offline.cjs"],{cwd:root,stdio:"inherit"})
   console.log("Local web pages built. No changes have been deployed. Run npm test and npm start to review them.")
   console.log("After deployment, verify "+conf.origin+"/privacy.html and "+conf.origin+"/support.html with npm run check-web.")
   console.log("For iPhone packaging use npm run setup once you have a registered Bundle ID.")
   return
  }
  const id=await ask("Registered Bundle ID",s.id.startsWith("com.example.")?"":s.id)
  const build=await ask("Apple build number",s.build)
  const conf=publicConfig({origin,publisher,supportEmail})
  checkID(id,build)
  console.log({...conf,id,build})
  if((await ask("Update release.json, Xcode settings and generated pages? Type YES",""))!=="YES")return console.log("No changes.")
  configure(conf,id,build)
  execFileSync(process.execPath,["tools/release.cjs","check"],{cwd:root,stdio:"inherit"})
 }finally{rl.close()}
}
function check(){
 const c=publicConfig(JSON.parse(read("release.json"))),s=settings()
 checkID(s.id,s.build)
 const p=read(project)
 for(const [key,value] of [["PRODUCT_BUNDLE_IDENTIFIER",s.id],["CURRENT_PROJECT_VERSION",s.build],["MARKETING_VERSION",s.version]]){
   const vals=[...p.matchAll(new RegExp(key+" = ([^;]+);","g"))].map(m=>m[1])
   assert.ok(vals.length>=2&&vals.every(v=>v===value),"Check Xcode Debug and Release "+key)
 }
 assert.ok(read("ios/Origin.txt").trim()===c.origin,"Wrong server. Run npm run ios.")
 const data=bundle()
 assert.ok(data===read("ios/Game.html")&&read("ASSETS.md")===read("ios/Notices.txt"),"Stale app resources. Run npm run ios.")
 for(const f of ["privacy.html","support.html","ios/Game.html"])assert.ok(read(f).includes("mailto:"+c.supportEmail),"Missing contact in "+f)
 console.log("Local configuration passed for "+s.id+" "+s.version+" ("+s.build+"). Verify signing separately.")
 console.log("Privacy "+c.origin+"/privacy.html\nSupport "+c.origin+"/support.html")
 return c
}
async function probe(origin,get=fetch,Socket=WebSocket){
 const request=async url=>{
   const r=await get(origin+url,{signal:AbortSignal.timeout(15000),redirect:"error",cache:"no-store",credentials:"omit"})
   if(!r.ok)throw Error(url+" returned HTTP "+r.status)
   return r
 }
 assert.equal((await (await request("/health")).text()).trim(),"ok")
 const status=await (await request("/health/storage")).json()
 assert.ok(status.connected===true&&status.storage==="turso"&&status.pendingSaves===0,"Check Turso and pending saves before deployment.")
 const id=JSON.parse(read("version.json")).build
 assert.equal((await (await request("/version.json")).json()).build,id,"Deploy the matching server and client first.")
 for(const f of ["privacy.html","support.html"]){
   const body=await (await request("/"+f)).text()
   assert.ok(body.replaceAll("\r","")===read(f).replaceAll("\r",""),"Remote "+f+" differs from your files.")
 }
 await new Promise((resolve,reject)=>{
   const s=new Socket(origin.replace(/^https:/,"wss:")+"/")
   const timer=setTimeout(()=>{s.close();reject(Error("WebSocket handshake timed out"))},15000)
   s.onopen=()=>{clearTimeout(timer);s.close();resolve()}
   s.onerror=()=>{clearTimeout(timer);reject(Error("Unable to open a secure game socket"))}
 })
}
function cloud(){
 const s=settings()
 check()
 const yaml=read("tools/codemagic.template").replace("PUBLIC_BUNDLE_ID",s.id)
 fs.writeFileSync(file("codemagic.yaml"),yaml,{flag:"wx"})
 console.log("Optional manual Codemagic workflow created. Review before committing. Running it on Codemagic uploads a signed build to App Store Connect. No automatic review submission.")
}
async function main(){
 switch(process.argv[2]){
 case "setup":return setup()
 case "setup-web":return setup(true)
 case "check-web":{
   const conf=publicConfig(JSON.parse(read("release.json")))
   require("../build-offline.cjs")
   console.log("Checking "+conf.origin+" against local web build "+JSON.parse(read("version.json")).build)
   await probe(conf.origin)
   return console.log("Hosted web checks passed. Test login and multiplayer separately.")
 }
 case "check":return check()
 case "cloud":return cloud()
 case "live":await probe(check().origin);return console.log("Server, storage status, release ID, privacy, support and socket connection passed. Test real accounts and matches on device.")
 default:throw Error("Choose setup-web, check-web, setup, check, live or cloud.")
 }
}
if(require.main===module)main().catch(e=>{console.error("STOP — "+e.message);process.exitCode=1})
module.exports={probe,publicConfig,configure,checkID,check,cloud}
