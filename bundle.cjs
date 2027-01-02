"use strict";
// Generate self-contained App Store resources from the same client as the web build.
const fs=require("node:fs"),path=require("node:path")
const root=path.join(__dirname,"..")
const read=name=>fs.readFileSync(path.join(root,name))
const config=require("../release.json")
function validate(c){
 if(!c.origin?.trim())throw Error("Set the public HTTPS origin in release.json before building for iPhone.")
 const u=new URL(c.origin)
 if(u.protocol!=="https:"||u.username||u.password||u.search||u.hash||u.pathname!=="/"||["localhost","127.0.0.1","[::1]"].includes(u.hostname))
   throw Error("Use your public HTTPS origin without an additional path.")
 if(!c.publisher?.trim()||/[\r\n]/.test(c.publisher)||!/^[a-z0-9._+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/i.test(c.supportEmail||""))throw Error("Set publisher and a valid supportEmail in release.json.")
 return u.origin
}
function bundle(){
 require("../build-offline.cjs")
 const src=read("index.html").toString().replace(/\?v=[a-f0-9]{20}(?=")/g,"")
 const url=(file,type)=>"data:"+type+";base64,"+read(file).toString("base64")
 const files=Object.fromEntries([0,1,2,3].map(i=>["art-"+i+".jpg",url("art-"+i+".jpg","image/jpeg")]))
 files["font-menu.woff2"]=url("font-menu.woff2","font/woff2")
 for(const w of [960,1672])files["cave"+w+".webp"]=url("cave"+w+".webp","image/webp")
 const css=read("styles.css").toString().replace(/url\(([^)]+)\)/g,(m,file)=>files[file]?'url("'+files[file]+'")':m)
 const tracks=fs.readdirSync(root).filter(f=>/^18-[a-z]+\.js$/.test(f))
 const scripts=tracks.map(f=>JSON.stringify(f.slice(0,-3))+":function(){\n"+read(f)+"\n}").join(",\n")
 const inline='<script>const packagedTracks={'+scripts+'};const packagedArt='+JSON.stringify([0,1,2,3].map(i=>files["art-"+i+".jpg"]))+';</script>'
 const html=src.replace(/<link\s(?:[^">]|"[^"]*")*>/g,"")
   .replace('full.onclick=goFullscreen;$("tools").appendChild(full);','/* Native game already occupies the full screen. */')
   .replace('<script defer src="updates.js"></script>',()=>'<style>'+css+'</style>'+inline)
   .replace('<script src="three.min.js"></script>',()=>'<script>'+read("three.min.js").toString().replace(/<\/script/gi,"<\\/script")+'</script>')
   .replace(/const s=document.createElement\("script"\);s.src=tracks11\[i\].*?document.head.append\(s\)/,'packagedTracks[tracks11[i]]()')
   .replace(/(srcset|src)="(cave\d+\.webp)"/g,(_,k,file)=>k+'="'+files[file]+'"')
   .replace(/const images=\["art-0\.jpg".*?\];/,()=> 'const images=[...packagedArt,"'+files["cave960.webp"]+'"];')
   .replace(`"art-'+i+'.jpg"`,`"'+packagedArt[i]+'"`)
   .replace('img.src="art-"+next[0]+".jpg"','img.src=packagedArt[next[0]]')
 return html
}
if(require.main===module){
 const origin=process.argv.includes("--preview")?"":validate(config)
 const html=bundle()
 fs.writeFileSync(path.join(__dirname,"Game.html"),html)
 fs.writeFileSync(path.join(__dirname,"Origin.txt"),origin+"\n")
 fs.copyFileSync(path.join(root,"ASSETS.md"),path.join(__dirname,"Notices.txt"))
 console.log("Bundled game for iOS",origin||"(preview resources only, configure release.json before archiving)")
}
module.exports={bundle,validate}

