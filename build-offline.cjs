// Stamp the page, service worker and HTTP fallback with the same reproducible release ID.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
require("./build-preview.cjs");
const read = name => fs.readFileSync(path.join(__dirname,name));
function write(name, text) {
  const dest = path.join(__dirname,name);
  if (!fs.existsSync(dest) || read(name).toString() !== text) fs.writeFileSync(dest,text);
}
const policy=require("./policy.cjs");
write("privacy.html",policy.page);
write("support.html",policy.support);
const names = fs.readdirSync(__dirname).sort();
const files = names.filter(f => /^(index\.html|privacy\.html|support\.html|updates\.js|styles\.css|three\.min\.js|\d\d-[\w-]+\.js|art-\d\.jpg|font-menu\.woff2|cave(?:960|1672)\.webp|icon\d+\.png|game\.webmanifest)$/.test(f));
const marker = /name="putt-build" content="[^"]+"/;
// Share the server payout schedule with the web page and the bundled iPhone game.
const {tourRewards,podiumPrizes}=require("./shop-store.cjs");
const html = read("index.html").toString()
 .replace(/"(updates\.js|styles\.css|three\.min\.js)(?:\?v=[a-f0-9]{20})?"/g,'"$1?v=PUTT_BUILD"')
 .replace(/const podiumPrizes=\[.*?\];/,"const podiumPrizes="+JSON.stringify(podiumPrizes)+";")
 .replace(/const tourRewards=\[.*?\];/,"const tourRewards="+JSON.stringify(tourRewards)+";")
 .replace(/<!--policy-start-->[\s\S]*?<!--policy-end-->/,()=>"<!--policy-start-->"+policy.body+"<!--policy-end-->");
if (!marker.test(html)) throw Error("Missing putt-build tag");
const worker = read("sw.js").toString().replace(/^const build=.*\r?\n/,"");
const hash = crypto.createHash("sha256").update(worker).update(html.replace(marker,""));
for (const name of names) {
  if ((files.includes(name) && name !== "index.html") || /^(accounts\.cjs|admin\.cjs|open\.cjs|recovery\.cjs|server\.js|sim\.js|league\.cjs|shop-store\.cjs|turso\.cjs|ws-.*\.cjs)$/.test(name))
    hash.update(name).update(read(name));
}
const build = hash.digest("hex").slice(0,20);
write("index.html",html.replaceAll("?v=PUTT_BUILD","?v="+build).replace(marker,'name="putt-build" content="'+build+'"'));
write("sw.js",'const build="'+build+'", files='+JSON.stringify(files)+';\n'+worker);
write("version.json",JSON.stringify({build})+"\n");
if (require.main === module) console.log("Build", build, "covers", files.length, "offline assets");
