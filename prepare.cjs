// Regenerate the flat GitHub upload without silently overwriting local edits.
const fs=require("node:fs"),path=require("node:path"),{createHash}=require("node:crypto");
const root=__dirname, manifest=path.join(root,".prepared.json");
const hash=b=>createHash("sha256").update(b).digest("hex");
if(!fs.existsSync(path.join(root,"server.js"))){
  if(!fs.existsSync(path.join(root,"server","server.js")))throw Error("Missing game server");
  console.log("Game folders already present");
}else{
  const old=fs.existsSync(manifest)?JSON.parse(fs.readFileSync(manifest)): {}, next={}, changes=[];
  for(const file of fs.readdirSync(root)){
    const dir=/^(?:server|sim|[\w-]*test)\.js$|^package(?:-lock)?\.json$/.test(file)?"server":
      /^(?:\d\d-[\w-]+|three\.min)\.js$/.test(file)?"js":file==="styles.css"?"css":null;
    if(!dir)continue;
    const source=path.join(root,file),dest=path.join(root,dir,file);
    next[file]=hash(fs.readFileSync(source));
    if(fs.existsSync(dest)){
      const current=hash(fs.readFileSync(dest));
      if(current===next[file])continue;
      if(current!==old[file])throw Error("Local edits in "+dest+". Merge them into the root source or use a clean extraction.");
    }
    changes.push({source,dest});
  }
  for(const {source,dest} of changes){
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.copyFileSync(source,dest);
  }
  fs.writeFileSync(manifest,JSON.stringify(next,null,2));
  console.log("Game folders ready ("+changes.length+" updated)");
}
