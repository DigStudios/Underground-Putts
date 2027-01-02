// Runs the game's own course + physics files on the server, so there is one set of rules.
const vm = require("vm"), fs = require("fs"), path = require("path");
// Read only the shared game scripts, once per process.
const html = fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
function sharedBlock(name) {
  const tag = '<script data-source="' + name + '">';
  const start = html.indexOf(tag);
  const end = html.indexOf('</script>',start);
  if (start < 0 || end < 0) throw Error("Missing shared script " + name);
  return html.slice(start + tag.length,end);
}
const sharedSource = ["01-helpers", "03-state", "10-rules", "11-course-builder", "14-controls", "15-physics", "23-pro-physics", "24-course-life"].map(sharedBlock).join("\n");
module.exports = function (legacy=false,version=legacy?1:12) {
  const stub = new Proxy(function () {}, {
    get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : stub), set: () => true, apply: () => stub, construct: () => stub,
  });
  const c = vm.createContext({ Math, document: stub, window: stub, THREE: stub, localStorage: stub, addEventListener() {}, setTimeout() {}, clearTimeout() {} });
  const shared=sharedSource.replace("const pipeRamps=true;","const pipeRamps="+(version>=12)+";").replace("const fastHeart=true;","const fastHeart="+(version>=11)+";").replace("const tunedRoll=true;","const tunedRoll="+(version>=10)+";").replace("const wideCup=true;","const wideCup="+(version>=10)+";").replace("const fixes21=true;","const fixes21="+(version>=8)+";").replace("const solidRotors=true;","const solidRotors="+(version>=9)+";")
    .replace("const BALL = 0.0637 * 2.5 * .875;",version>=9?"const BALL = 0.0637 * 2.5 * .875;":version>=7?"const BALL = 0.0637 * 2.5;":"const BALL = 0.0637;").replace("const grandTour=true;","const grandTour="+(version>=6)+";").replace("const legacyRoll12=false;","const legacyRoll12="+(legacy===true)+";")
    .replace("const reboundV3=true;","const reboundV3="+(version>=3)+";")
    .replace("const powerSkipV4=true;","const powerSkipV4="+(version>=4)+";")
    .replace("const arcadeV5=true;","const arcadeV5="+(version>=5)+";");
  // Keep the hot physics loop and its bindings within a single per-room closure.
  return vm.runInContext(`(function(Math){
  ${shared}
  var toast, beep, hud, nextTurn;
  var SET={sfx:0}, cur; toast=beep=hud=function(){}; nextTurn=function(){cur.moving=false};
  function use(p){cur=p;P=[p];turn=0;vx=p.vx;vy=p.vy;vz=p.vz;shot=p.shot}
  function keep(p){p.vx=vx;p.vy=vy;p.vz=vz}
  function constrain(p){use(p);rail(p);keep(p)}
  function clock(t){obsNow=t}
  function course(i,seed,c=0,limit=DEFAULT_LIMIT,variant="classic"){rules11=variant;strokeLimit=limit;obsNow=0;setCourse(c);H=i;hole=mkHole(i);return hole}
  function hitBall(p,a,power,spin=0,brake=0){p.spin=spin;p.brake=brake;use(p);aim=a;pw=power;state="aim";charging=true;release();p.shot=shot;p.moving=true;keep(p)}
  function stepBall(p,steps=12,solo=false){
    // Each player gets the same interval. Sample moving geometry on every
    // substep and restore the start for the next player in this server tick.
    const start=obsNow;
    use(p);
    for(let i=0;i<steps&&p.moving;i++){
      obsNow=solo?obsNow+STEP:start+(i+1)*STEP;
      physics(STEP);
    }
    if(!solo)obsNow=start;
    keep(p);
  }
  function wake(p,until){
    if(p.moving||p.done||!(p.sweepAt<=until&&Number.isFinite(p.sweepAt)))return false;
    use(p);wakeBall(p);keep(p);p.shot=shot;p.moving=true;return true;
  }
  return {wake,time:()=>obsNow,flySeconds:()=>flightRoute(hole).seconds,score:strokeScore, surface:surf, constrain, course, clock, hit:hitBall, step:stepBall, height:H0, BALL};
  })(Math)`,c);
};
