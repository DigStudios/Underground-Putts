// Runs the game's own course + physics files on the server, so there is one set of rules.
const vm = require("vm"), fs = require("fs"), path = require("path");
module.exports = function () {
  const stub = new Proxy(function () {}, {
    get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : stub), set: () => true, apply: () => stub, construct: () => stub,
  });
  const c = vm.createContext({ document: stub, window: stub, THREE: stub, localStorage: stub, addEventListener() {}, setTimeout() {}, clearTimeout() {} });
  const run = (s) => vm.runInContext(s, c);
  for (const f of ["01-helpers", "03-state", "11-course-builder", "14-controls", "15-physics", "23-pro-physics", "24-course-life"])
    run(fs.readFileSync(path.join(__dirname, "../js", f + ".js"), "utf8"));
  run(`var SET={sfx:0}, cur; toast=beep=hud=function(){}; nextTurn=function(){cur.moving=false};
  function use(p){cur=p;P=[p];turn=0;vx=p.vx;vy=p.vy;vz=p.vz;shot=p.shot}
  function keep(p){p.vx=vx;p.vy=vy;p.vz=vz}
  function constrain(p){use(p);rail(p);keep(p)}
  function clock(t){obsNow=t}
  function course(i,seed,c=0){setCourse(c);SEED=seed;H=i;hole=mkHole(i);return hole}
  function hitBall(p,a,power){use(p);aim=a;pw=power;state="aim";charging=true;release();p.shot=shot;p.moving=true;keep(p)}
  function stepBall(p,steps=12){use(p);for(let i=0;i<steps&&p.moving;i++)physics(STEP);keep(p)}`);
  return { constrain:c.constrain, course: c.course, clock: c.clock, hit: c.hitBall, step: c.stepBall, height: c.H0, BALL: run("BALL") };
};
