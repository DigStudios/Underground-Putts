"use strict"
const assert=require("node:assert/strict")
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),os=require("node:os")
const {bundle,validate}=require("../ios/bundle.cjs")
const read=name=>fs.readFileSync(path.join(__dirname,"..",name),"utf8")
function packaging(){
 const config={origin:"https://golf.example.org/",publisher:"Publisher",supportEmail:"help@example.org"}
 for(const origin of ["","http://app.example.org","https://localhost","https://example.org/private","https://user:pwd@example.org"])assert.throws(()=>validate({...config,origin}))
 assert.throws(()=>validate({...config,publisher:""}))
 assert.throws(()=>validate({...config,supportEmail:""}))
 assert.equal(validate(config),"https://golf.example.org")
 const mobile=bundle(),web=read("index.html"),sw=read("sw.js")
 const {build}=JSON.parse(read("version.json"))
 assert.ok(sw.startsWith('const build="'+build+'"'))
 for(const f of JSON.parse(sw.match(/files=(\[.*?\]);/)[1]))assert.ok(read(f).length)
 for(const file of [mobile,web]){
   for(const id of ["welcome24","guest24","forgot24","savedCode24"])assert.ok(file.includes('id="'+id+'"'))
   assert.ok(file.includes("8–128 characters"))
   const prizes=JSON.parse(file.match(/const podiumPrizes=(\[.*?\]);/)[1])
   assert.deepEqual(prizes,[35,25,15])
   assert.deepEqual(prizes,require("../shop-store.cjs").podiumPrizes)
   const payouts=JSON.parse(file.match(/const tourRewards=(\[.*?\]);/)[1])
   assert.deepEqual(payouts,require("../shop-store.cjs").tourRewards)
   assert.deepEqual(payouts.map(t=>t.total),[175,400,600,800,1200])
   const ids=JSON.parse(file.match(/const ids=(\["basketball".*?\]);/)[1])
   assert.deepEqual(ids,[...require("../shop-store.cjs").skins,"classic"])
   assert.ok(file.includes('17 balls · 500–750 coins')&&file.includes('"Spooky"')&&file.includes('fullFinish(g,i)'))
   assert.ok(file.includes('name="putt-build" content="'+build+'"'))
   assert.ok(file.includes(require("../policy.cjs").body))
   assert.ok(file.includes("Mystery Map")&&file.includes("voteRoom12(m)")&&file.includes('id="courseVote"'))
   assert.doesNotMatch(file,/Saving shot|id="savingOpen"|id="cs"|id="cupLeg11"/)
   const menu=file.slice(file.indexOf('<section class="modes"'),file.indexOf("</section>",file.indexOf('<section class="modes"')))
   assert.deepEqual([...menu.matchAll(/<button id="([^"]+)"/g)].map(m=>m[1]),["career","playOnline","tournaments","shop"])
   assert.ok(menu.includes('id="tournaments" class="mode"'))
   assert.ok(menu.includes('<span class="desc">Underground Open</span>')&&!menu.includes('data-locked="Tournaments"'))
   assert.ok(file.includes('onTour?esc(button.dataset.require):"Opening Soon"'))
 }
 assert.equal(read("privacy.html"),require("../policy.cjs").page)
 assert.equal(read("support.html"),require("../policy.cjs").support)
 assert.ok(sw.includes("support.html"))
 assert.ok(!mobile.includes('$("tools").appendChild(full)'))
 assert.ok(read("ios/PrivacyInfo.xcprivacy").includes("NSPrivacyCollectedDataTypeProductInteraction"))
 assert.ok(read("ios/PrivacyInfo.xcprivacy").includes("NSPrivacyCollectedDataTypeEmailAddress"))
 assert.ok(read("ios/UndergroundPutt.xcodeproj/xcshareddata/xcschemes/UndergroundPutt.xcscheme").includes('BlueprintIdentifier="00000000000000000000001A"'))
 assert.doesNotMatch(mobile,/<link\s|<script[^>]*\ssrc=|<text y=%22|updates\.js|src(?:set)?="cave\d+\.webp"/i)
 for(const sound of ["cavern","drift","mine","molten","temple","tour","win"])assert.ok(mobile.includes('"18-'+sound+'":function()'))
 assert.ok(mobile.includes("packagedTracks[tracks11[i]]()"))
 assert.ok(mobile.includes("data:font/woff2;base64,")&&mobile.includes("data:image/webp;base64,")&&mobile.includes("data:image/jpeg;base64,"))
 let n=0
 for(const m of mobile.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))new vm.Script(m[1],{filename:"bundle-script-"+ ++n,displayErrors:false})
 assert.ok(n>15)
 const pbx=read("ios/UndergroundPutt.xcodeproj/project.pbxproj")
 assert.equal(pbx.match(/INFOPLIST_KEY_UIApplicationSceneManifest_Generation = YES/g)?.length,2)
 assert.match(read("ios/Game.swift"),/class SceneDelegate: UIResponder, UIWindowSceneDelegate/)
 const ids=[...pbx.matchAll(/^([0-9A-F]{24}) = /gm)].map(m=>m[1])
 for(const id of pbx.match(/[0-9A-F]{24}/g))assert.ok(ids.includes(id))
 for(const res of ["Game.swift","Game.html","PrivacyInfo.xcprivacy","Origin.txt","Notices.txt","Assets.xcassets"])assert.ok(pbx.includes('"'+res+'"')&&fs.existsSync(path.join(__dirname,"..","ios",res)))
 const png=fs.readFileSync(path.join(__dirname,"../ios/Assets.xcassets/AppIcon.appiconset/AppIcon.png"))
 assert.equal(png.readUInt32BE(16),1024)
 assert.equal(png.readUInt32BE(20),1024)
 assert.ok([0,2,3].includes(png[25]))
 const render=read("tools/render.example.yaml")
 assert.ok(render.includes("plan: starter")&&render.includes("mountPath: /var/data")&&render.includes("value: /var/data/putt-pending.sqlite"))
 for(const skin of ["King Smiley","Flashpoint","Riptide","Nightfall","Sun Koi","Frost Moth","Ember Wing"])assert.ok(read("README.md").includes(skin))
 console.log("Verified web cache, policy, release configuration, Xcode references, icon, audio, shop documentation and",n,"packaged scripts.")
}
async function replay(){
 const source=read("server.js")
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"putt-queue-")),file=path.join(dir,"pending.sqlite")
 const code=source.slice(source.indexOf("const pending=new Map()"),source.indexOf("// Apply aliases")).replace("const db=new DatabaseSync","const db=globalThis.db=new DatabaseSync")+
 source.slice(source.indexOf("async function saveEntries("),source.indexOf("async function persistMatch"))+
 "\nopenOutbox();globalThis.state={pending,saveEntries,canDelete}"
 let retry=0,ctx
 function boot(write){
   ctx={require,rooms:new Map(),process:{env:{PUTT_OUTBOX:file}},cloud:{write},setTimeout(fn,ms){retry=ms},console:{warn(){}}}
   vm.runInNewContext(code,ctx)
   return ctx.state
 }
 try{
   let queue=boot(async()=>{throw Error("service unavailable")})
   const entries=[["event-42","match","player-123456",25,1,"tag"]]
   void queue.saveEntries(entries)
   await new Promise(setImmediate)
   assert.equal(retry,1500)
   assert.equal(queue.pending.size,1)
   assert.equal(queue.canDelete(entries[0][2]),false)
   ctx.db.close()
   let writes=0
   queue=boot(async data=>{assert.equal(JSON.stringify(data),JSON.stringify(entries));writes++})
   assert.equal(queue.pending.size,1)
   await queue.saveEntries(queue.pending.get("event-42"))
   assert.equal(queue.canDelete(entries[0][2]),true)
   assert.equal(writes,1)
   ctx.db.close()
   assert.equal(boot(()=>assert.fail()).pending.size,0)
   console.log("Verified failed result write, deletion guard, SQLite queue restart, stable replay IDs and clean next restart.")
 }finally{
   if(ctx?.db?.isOpen)ctx.db.close()
   if(fs.existsSync(file))fs.unlinkSync(file)
   fs.rmdirSync(dir)
 }
}
packaging()
async function releaseChecks(){
 const {probe,publicConfig,checkID}=require("../tools/release.cjs")
 assert.throws(()=>publicConfig({origin:"https://app.example.org",publisher:"Publisher",supportEmail:"hello@example.org"}))
 assert.throws(()=>checkID("com.example.undergroundputt","1"))
 assert.throws(()=>checkID("org.studio.putt","0"))
 checkID("org.studio.putt","1")
 const fake="https://check.invalid"
 const mock=async url=>{
   const p=url.slice(fake.length+1)
   return new Response(p==="health"?"ok":p==="health/storage"?JSON.stringify({storage:"turso",connected:true,pendingSaves:0}):read(p))
 }
 class Socket{constructor(url){assert.equal(url,"wss://check.invalid/");queueMicrotask(()=>this.onopen())}close(){}}
 await probe(fake,mock,Socket)
 await assert.rejects(probe(fake,u=>u.endsWith("/version.json")?new Response('{"build":"wrong"}'):mock(u),Socket),/matching server/)
 await assert.rejects(probe(fake,u=>u.endsWith("/storage")?new Response('{"storage":"turso","connected":false}'):mock(u),Socket),/Check Turso/)
 console.log("Release tests passed for support, privacy manifest, shared scheme, placeholder rejection, simulated services, wrong version and disconnected storage.")
}
replay().then(releaseChecks).catch(e=>{console.error(e);process.exitCode=1})
