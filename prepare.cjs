// Restore the folder layout after a flat GitHub upload. Never replace edited files.
const fs=require("node:fs"), path=require("node:path");
const root=__dirname;
if(!fs.existsSync(path.join(root,"server.js"))){
  if(!fs.existsSync(path.join(root,"server","server.js")))throw Error("Missing game server");
  console.log("Game folders already present");
}else{
  for(const file of fs.readdirSync(root)){
    const dir=/^(?:server|sim|[\w-]*test)\.js$|^package(?:-lock)?\.json$/.test(file)?"server":
      /^(?:\d\d-[\w-]+|three\.min)\.js$/.test(file)?"js":file==="styles.css"?"css":null;
    if(!dir)continue;
    fs.mkdirSync(path.join(root,dir),{recursive:true});
    const source=path.join(root,file), dest=path.join(root,dir,file);
    if(fs.existsSync(dest)&&fs.readFileSync(source).equals(fs.readFileSync(dest)))continue;
    fs.copyFileSync(source,dest,fs.constants.COPYFILE_EXCL);
  }
  console.log("Game folders ready");
}
