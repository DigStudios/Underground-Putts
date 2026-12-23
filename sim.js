// Compile the original scripts once. Each room gets private closure state.
// A fixed physics clock is passed explicitly so every ball sees the same obstacles.
const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const files=["01-helpers","03-state","11-course-builder","14-controls","15-physics","23-pro-physics","24-course-life"];
const source=files.map(f=>fs.readFileSync(path.join(__dirname,"../js",f+".js"),"utf8")).join("\n");
const stub=new Proxy(function(){},{get:()=>stub,set:()=>true,apply:()=>stub});
const factory=vm.compileFunction(`
  ${source}
  let SET={sfx:0}, cur;
  function toast(){} function beep(){} function hud(){}
  function nextTurn(){cur.moving=false}
  function use(p){cur=p;P[0]=p;turn=0;vx=p.vx;vy=p.vy;vz=p.vz;shot=p.shot}
  function keep(p){p.vx=vx;p.vy=vy;p.vz=vz}
  function constrain(p){use(p);rail(p);if(!p.cup&&!insideCourse(p.x,p.z))offCourse(p);keep(p)}
  function course(i,seed=0,index=0,settings={}){
    selectCourse(index); matchRules={...defaultRules(),...settings};
    H=i;hole=mkHole(i);hole.elapsed=0;return hole
  }
  function hitBall(p,a,power,type="roll"){
    use(p);aim=a;pw=power;shotType=type;state="aim";charging=true;release();
    p.shot=shot;p.moving=true;keep(p)
  }
  function step(p,steps=12,elapsed=hole.elapsed){
    use(p);hole.elapsed=elapsed;
    for(let i=0;i<steps&&p.moving;i++){physics(STEP);hole.elapsed+=STEP}
    keep(p)
  }
  return {constrain,course,hit:hitBall,step,height:H0,BALL,courseCount:COURSES.length};
`,["document","window","THREE","localStorage","addEventListener","setTimeout","clearTimeout"]);
const noop=()=>{};
module.exports=()=>factory(stub,stub,stub,stub,noop,noop,noop);
