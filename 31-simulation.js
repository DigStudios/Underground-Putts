// Generated from shared physics by build-preview.cjs
const previewSim=(()=>{
const stub = new Proxy(function () {}, {
    get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : stub), set: () => true, apply: () => stub, construct: () => stub,
  });
  const document=stub,window=stub,localStorage=stub,THREE=stub,navigator={},addEventListener=stub,clearTimeout=stub,setTimeout=stub;
// 01-helpers.js - Small shortcuts: find elements, save/load, password hashing
const $ = (id) => document.getElementById(id),
  COL = ["#ffffff","#ff987b","#69eafa","#ffdf62","#c7a0ff","#99ff8d","#ff91cd","#a1c4ff","#ffb057","#b6ffef","#fc7474","#e4fc5c"];
const ls = (k, d) => {
    try {
      return JSON.parse(localStorage.getItem(k)) ?? d;
    } catch (e) {
      return d;
    }
  },
  sv = (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  };
async function hash(s) {
  try {
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
    return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
  } catch (e) {
    let h = 5381;
    for (const c of s) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
    return "" + h;
  }
}
const BALL = 0.0637; // ball radius

// 03-state.js - Shared game variables (players, hole, turn, speed...)
let me = null,
  P = [],
  setupList = [],
  H = 0,
  N = 1,
  hole,
  turn = 0,
  state = "menu",
  pw = 0,
  charging = false,
  ct = 0,
  aim = 0,
  camMode = 0,
  camHead = 0,
  vx = 0,
  vz = 0,
  vy = 0,
  shot = { x: 0, z: 0 },
  arrow,
  world,
  renderer,
  scene,
  camera,
  tt = 0,
  toastT;

// Shared by browser practice, prediction, and the authoritative simulation.
const DEFAULT_LIMIT = 8;
let strokeLimit = DEFAULT_LIMIT;
function strokeScore(player, limit = strokeLimit) {
  return player.outcome === "holed" ? player.st : limit + 1;
}
function launchSpeed(power) {
  return power<=0?0:power<.14?.12+15.7*power:1.1+8.7*power; // short holds still roll forward
}
function chargePower(seconds) {
  return 1 - Math.abs((seconds / 1.0) % 2 - 1); // steady, even fill
}
function barrierOffset(time, phase) {
  return Math.sin(time * 1.3 + phase) * 1.05;
}
function barrierSpeed(time, phase) {
  return Math.cos(time * 1.3 + phase) * 1.365;
}
const GAP_DEPTH=.55, DECK_HALF=.8, ARM_HALF=1, ARM_RADIUS=.09;
const rotorAngle=(o,t)=>t*1.1+o.phase;
const CART={halfWidth:.49,halfDepth:.29,travel:.87,rate:1.68};
function obstacleMotion(o,time){
  if(o.k==="m"){
    const phase=time*CART.rate+o.phase;
    return {offset:CART.travel*Math.sin(phase),speed:CART.travel*CART.rate*Math.cos(phase)};
  }
  return {offset:barrierOffset(time,o.phase),speed:barrierSpeed(time,o.phase)};
}

// Same normal restitution and tangential grip in the planner and rail solver.
const cushionBounce=(r,vn)=>r.backstop?.34:.84-Math.min(.12,-vn*.015)-Math.max(0,.16+vn)*.5;
const cushionSlip=vn=>1-Math.min(.025,-vn*.004);

const rng = (s) => () => (
  (s = Math.imul(s ^ (s >>> 15), 1 | s)),
  (s = (s + Math.imul(s ^ (s >>> 7), 61 | s)) ^ s),
  ((s ^ (s >>> 14)) >>> 0) / 4294967296
);
// Caves. All coordinates in metres. Each hole is a centre line from tee to cup;
// Ordinary lanes have offset cushions. Forks override their outlines and islands.
let HOLES=[
  {name:"Crystal Hollow",par:1,path:[[0,0],[0,-10.35]]},
  {name:"Quartz Elbow",par:2,path:[[0,0],[0,-7],[5,-12]]},
  {name:"Lantern Corner",par:2,path:[[0,0],[0,-9],[8,-9]]},
  {name:"Miner's Hook",par:2,path:[[0,0],[0,-9],[-8,-9]]},
  {name:"Twin Bends",par:2,path:[[0,0],[0,-7],[6,-12],[6,-19]]},
  {name:"Deep Drift",par:2,path:[[0,0],[0,-7],[-6,-12],[-6,-20]]},
  {name:"Serpent Seam",par:2,path:[[0,0],[0,-7],[6,-11],[0,-17],[0,-22]]},
  {name:"Horseshoe",par:2,path:[[0,0],[0,-11],[7,-13],[10,-5]]},
  {name:"The Mother Lode",par:2,path:[[0,0],[0,-8],[7,-12],[7,-19],[0,-25]]}
];
const HW=1.68;
// New courses: name | path points | obstacles (kind, fraction along hole, metres right of centre)
// m = minecart, b = moving barrier, c = conveyor, h = water or lava, f = steam vent
function course9(rows){return rows.map(([name,path,obs=""],i)=>({name,par:i?2:1,
  path:path.split(" ").map(p=>p.split(",").map(Number)),
  obs:obs?obs.split(" ").map(o=>{const [k,t,u=0]=o.split(":");return {k,t:+t,u:+u};}):[]}));}
const THEMES=[
  {turf:["#258962","#43b679","#37aa71"],sky:0x19162f,rock:[0x393460,0x34315c,0x413869,0x262850,0x20203f,0x534775],pool:"#0f4a68",foam:"#7ff4ff66",danger:0x1c86c4},
  {turf:["#6d6a3a","#9a9252","#8b8449"],sky:0x1d130d,rock:[0x5a3d2b,0x4b3325,0x6b4a32,0x3a281f,0x2e211a,0x7a5a3c],pool:"#2b2118",foam:"#c9a26a55",danger:0x1c86c4},
  {turf:["#3d7a73","#62a99c","#559b90"],sky:0x0d1f26,rock:[0x52666a,0x46595e,0x62787a,0x354549,0x2a373c,0x788b86],pool:"#0e5a63",foam:"#b8fff066",danger:0x1c86c4},
  {turf:["#5b4650","#836370","#765866"],sky:0x240b0a,rock:[0x3b2224,0x2f1c20,0x4c2a26,0x241518,0x1c1013,0x5e342b],pool:"#c4380a",foam:"#ffe25aaa",danger:0xff5a14}];
const COURSES=[{name:"Crystal Caves",holes:HOLES},
{name:"Forgotten Mines",holes:course9([
  ["First Shift","0,0 0,-11","c:.3"],
  ["Cart Track","0,0 0,-8 6,-13 6,-18","b:.55"],
  ["Timber Turn","0,0 0,-9 -8,-12","c:.22"],
  ["Ore Chute","0,0 0,-8 -5,-13 -5,-21","c:.2 b:.7"],
  ["Broken Bridge","0,0 0,-20","h:.35:-.9 h:.65:.9"],
  ["Winch House","0,0 0,-10 9,-10","b:.3 b:.7"],
  ["Switchback","0,0 0,-7 7,-11 0,-16 0,-22","b:.5"],
  ["Deep Shaft","0,0 0,-10 -7,-14 -12,-9","h:.55:.9 c:.2"],
  ["Foreman's Run","0,0 0,-9 6,-13 6,-20 0,-25","c:.15 b:.45 h:.75:-.9"]])},
{name:"The Lost Kingdom",holes:course9([
  ["Old Gate","0,0 0,-12","b:.5"],
  ["Falls Walk","0,0 0,-9 7,-13","h:.4:.9"],
  ["Sunken Hall","0,0 0,-8 -6,-12 -6,-20","b:.35 h:.7:-.9"],
  ["King's Stair","0,0 0,-7 5,-12 -2,-18 -2,-23","b:.6"],
  ["Twin Statues","0,0 0,-19","b:.33 b:.66"],
  ["Temple Bend","0,0 0,-10 10,-12","h:.3:-.9 f:.6"],
  ["The Aqueduct","0,0 0,-8 0,-14 -8,-18","h:.25:.9 h:.45:-.9 b:.75"],
  ["Crown Walk","0,0 0,-10 7,-13 10,-5","b:.4 b:.7"],
  ["Throne Room","0,0 0,-9 -7,-13 -7,-20 0,-26","b:.25 h:.55:.9 b:.8"]])},
{name:"The Molten Core",holes:course9([
 ["Cinder Plunge","0,0 0,-12 5,-18 5,-32","D:.3:.8 X:.72 h:.9:-1"],
 ["Island Hopper","0,0 0,-34","X:.3 X:.55 X:.8"],
 ["Ferry of Flame","0,0 0,-11 -7,-18 -7,-33","P:.2 s:.55:.8 P:.8 D:.62:.6"],
 ["The Millstones","0,0 0,-13 6,-19 0,-27 0,-37","R:.17 R:.52:.4 R:.84"],
 ["Lava Needle","0,0 0,-20",""],
 ["Forge Leap","0,0 0,-15 -8,-22 -8,-38","X:.22 R:.55 D:.68:.9 P:.82"],
 ["Devil's Gamble","0,0 0,-12 9,-17 9,-26 0,-32 0,-38","W:.14:-1 R:.4 P:.66 X:.93"],
 ["The Great Stair","0,0 0,-10 6,-16 6,-26 -2,-33 -2,-42","D:.2:.7 D:.5:.7 D:.8:.7 h:.38:.9 b:.65"],
 ["World's Heart","0,0 0,-13 8,-19 8,-31 0,-38 0,-50","D:.18:.8 X:.2 R:.4 P:.6 b:.74 X:.9"]])}];
// Par reflects bends, hazard placement and the required approach.
const pars = [
  [2,2,2,2,3,3,3,3,4],
  [2,3,3,3,3,3,4,3,4],
  [3,3,3,4,4,3,4,4,4],
  [4,4,3,4,4,4,5,4,5]
];
COURSES.forEach((course,c)=>course.holes.forEach((h,i)=>h.par=pars[c][i]));
const coursePar = c => COURSES[c].holes.reduce((total,h)=>total+h.par,0);

// Optional edge lies. Each is placed relative to the local lane direction.
const surfaceZones = [
  {2:["rough",.28,-1.13],4:["sand",.68,1.13],7:["rough",.31,1.1]},
  {4:["sand",.23,-1.10],3:["rough",.43,1.12],7:["sand",.75,-1.1]},
  {1:["slick",.67,-.65],3:["rough",.25,1.12],8:["sand",.65,-1.10]},
  {2:["slick",.66,.65],5:["sand",.44,-1.10],8:["slick",.4,-.65]}
];
function surfacePatch(way, spec) {
  if(!spec) return null;
  const [kind, fraction, side] = spec;
  const q = way[Math.floor(fraction*(way.length-1))];
  const cos = Math.cos(q.a), sin = Math.sin(q.a);
  return {kind,x:q.x+cos*side,z:q.z+sin*side,cos,sin,
    width:kind==="slick"?.77:.49, length:kind==="slick"?1.45:1.12};
}
let COURSE=0;
function setCourse(c){COURSE=COURSES[c]?c:0;HOLES=COURSES[COURSE].holes;}
// Gentle mounds [x,z,height,radius] and rock islands [x,z,halfWidth,halfLength].
// Hole 1 stays flat and open.
const HILLS={1:[[0,-4,.17,1.6]],2:[[4,-9,.2,1.7]],3:[[-4,-9,-.16,1.7]],4:[[6,-15.5,-.15,1.6]],
  5:[[-6,-15.5,.18,1.7]],6:[[0,-4,.2,1.7],[3,-14,-.15,1.6]],7:[[0,-6,.2,1.8]],8:[[7,-15.5,.19,1.7]]};
const ISLANDS={5:[[0,-6.04,.47,.52]],4:[[0,-4.6,.38,.8]],6:[[0,-19.3,.35,.55]],8:[[0,-4.5,.42,.9]]};
function centreLine(path){
  const n=path.length, pts=path.map(p=>p.slice());
  const unit=(a,b)=>{const d=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/d,(b[1]-a[1])/d,d];};
  const s=unit(pts[0],pts[1]), e=unit(pts[n-2],pts[n-1]);
  pts[0]=[-s[0]*1.25,-s[1]*1.25];
  pts[n-1]=[path[n-1][0]+e[0]*1.8,path[n-1][1]+e[1]*1.8];
  const out=[pts[0]];
  for(let i=1;i<n-1;i++){
    const B=pts[i],u=unit(B,pts[i-1]),v=unit(B,pts[i+1]);
    const d=Math.min(3.2,u[2]*.5,v[2]*.5);
    for(let k=0;k<=10;k++){
      const t=k/10,a=(1-t)*(1-t),c=t*t;
      out.push([B[0]+(a*u[0]+c*v[0])*d,B[1]+(a*u[1]+c*v[1])*d]);
    }
  }
  out.push(pts[n-1]);
  return out;
}
// One signature fork per course. Both fairways are playable parts of the
// same polygon, with a closed island whose edges use the ordinary rail solver.
const forks=[
  {index:4,name:"Prism Pass",length:18,side:1,gap:.57,width:5.45,tip:"Blue ice carries the direct line"},
  {index:1,name:"Switchyard Split",length:19,side:-1,gap:.68,width:6.2,tip:"Time the cart or bank left"},
  {index:4,name:"The Sun Gate",length:21,side:1,gap:.77,width:6.7,tip:"Beat the gate or detour right"},
  {index:4,name:"Lava Needle",length:34,side:-1,gap:.73,width:5.7,tip:"Time both ferries or take the left lane"}
];
forks.forEach((fork,c)=>{
  const h=COURSES[c].holes[fork.index];
  h.name=fork.name;
  h.path=[[0,0],[0,-fork.length]];
  h.obs=[];
});
function shapeFork(fork,L,R){
  const {side,length:d,gap:g,width:w}=fork;
  const outer=side>0?R:L, inner=side>0?L:R;
  const shoulder=d*.33;
  outer.splice(3,0,[side*2.1,-2],[side*(w-.6),-shoulder+1.1],
    [side*w,-shoulder],[side*w,-d+shoulder],[side*(w-.6),-d+shoulder-1.1],[side*2.1,-d+2]);
  inner.splice(3,0,[-side*1.65,-3],[-side*g,-shoulder],[-side*g,-d+shoulder],[-side*1.65,-d+3]);
  return [[side*g,-shoulder+.55],[side*(w-3.2),-shoulder-.5],
    [side*(w-3.2),-d+shoulder+.5],[side*g,-d+shoulder-.55]];
}
function trackObject(k,x,z,phase=0){
  return {k,x,z,rx:1,rz:0,fx:0,fz:-1,phase};
}
function decorateFork(h,fork){
  const {length:d,side,width}=fork;
  h.fork=fork;
  h.patch=null;
  const z=-d/2;
  h.hills=[{x:side*(width-1.6),z,h:.13,R:1.55}];
  if(COURSE===0) h.patch={kind:"slick",x:0,z,cos:1,sin:0,width:.49,length:2.55};
  if(COURSE===1) h.obs.push(trackObject("m",0,-4.05,1.15));
  if(COURSE===2) h.obs.push(trackObject("b",0,-4.2,2.1),trackObject("c",0,z));
  if(COURSE===3) h.obs.push(trackObject("h",-.69,z+5),trackObject("h",.69,z-5),trackObject("R",0,z),trackObject("P",0,-5.5,1),trackObject("P",0,5.5-d,3));
  return h;
}
const relief=[
  {},
  {2:[0,-2.4,.14,1.4],3:[0,-2.55,-.16,1.4],7:[0,-2.55,.17,1.45]},
  {1:[0,-2.7,.14,1.4],3:[0,-3.3,.19,1.8],7:[0,-2.45,-.16,1.35]},
  {2:[0,-2.65,.14,1.5],3:[0,-3.45,.16,1.65],7:[0,-2.65,.18,1.55]}
];
// Special holes use world coordinates, shared with room simulation and maps.
function addFeatures(h,i){
  const c=COURSE;
  if(c===3){
    const out=[];
    for(const o of h.obs){
      if(o.k==="D"){h.drops.push([o.z,o.u]);continue;}
      if(o.k==="X")out.push({...o,k:"ramp",x:o.x-o.fx*.8,z:o.z-o.fz*.8,half:HW});
      if(o.k==="s")Object.assign(o,{k:"spring",radius:.345});
      if(o.k==="W"){const q=h.way[Math.floor(h.way.length*.36)];
        Object.assign(o,{k:"rift",radius:.45,exit:{x:q.x,z:q.z,dx:Math.sin(q.a),dz:-Math.cos(q.a)}});}
      out.push(o);
    }
    h.obs=out;
    h.tip=[
      "Ride the drop, then jump the gap after the bend",
      "Keep speed through all three jumps",
      "Wait for the ferry deck to cross your line",
      "Aim past the tips of the three turning arms",
      forks[3].tip,
      "Jump first, then time the rotor and ferry",
      "Take the blue portal on the left for a shortcut",
      "Three downhill steps add speed. Ease off the power",
      "Save speed for the final jump beyond the gate"
    ][i];
    return h;
  }
  if(i===2){
    const layouts=[[[.57,-4.5],[-.71,-6.7]],[[.91,-3.65]],[[-.53,-3.2],[.81,-5.25]],[[.57,-4.64]]];
    for(const [x,z] of layouts[c]) h.obs.push({...trackObject("spring",x,z),radius:.345});
    h.tip="Bank off the lit bumpers";
  }
  if(i===5){
    const x=[0,0,-.62,0][c];
    h.obs.push({...trackObject("ramp",x,-3.55),half:.51});
    h.tip=["Jump the crystal splitter","Launch over the cart","Clear the pool or stay right","Fly over the steam vent"][c];
  }
  if(i===7){
    const x=[-.92,.96,-1.01,.87][c], z=[-3.67,-4.18,-4.75,-4.3][c];
    const angle=h.way.at(-1).a,dx=Math.sin(angle),dz=-Math.cos(angle);
    const exit={x:h.cup.x-3.2*dx,z:h.cup.z-3.2*dz,dx,dz};
    h.obs.push({...trackObject("rift",x,z),exit,radius:.45});
    h.tip="Aim at the blue ring to skip the bend";
  }
  return h;
}
let rules11="classic";
function mkHole(i=0) {
  const d=HOLES[i]||HOLES[0], line=centreLine(d.path), L=[], R=[];
  line.forEach((p,k)=>{
    const a=line[Math.max(0,k-1)], b=line[Math.min(line.length-1,k+1)];
    let tx=b[0]-a[0],tz=b[1]-a[1]; const m=Math.hypot(tx,tz); tx/=m;tz/=m;
    // rounded ends: pull the corners in at the tee and behind the cup
    const ends=k===0?1:k===line.length-1?-1:0;
    const at=(side,w,s)=>[p[0]-tz*side*w+tx*s,p[1]+tx*side*w+tz*s];
    for(const [side,arr] of [[-1,L],[1,R]]){
      if(!ends) arr.push(at(side,HW,0));
      else {
        const c=[at(side,HW-.56,0),at(side,HW-.16,ends*.16),at(side,HW,ends*.56)];
        arr.push(...(ends>0?c:c.reverse()));
      }
    }
  });
  const fork=forks[COURSE].index===i?forks[COURSE]:null;
  const island=fork?shapeFork(fork,L,R):null;
  const points=[...L,...R.reverse()];
  // islands wind the opposite way to the outline so their normals face the grass
  const area=q=>q.reduce((s,[x,z],k)=>{const [u,v]=q[(k+1)%q.length];return s+x*v-u*z;},0);
  const islands=((COURSE||fork?null:ISLANDS[i])||[]).map(([x,z,w,l])=>{
    const q=[[x-w,z],[x,z-l],[x+w,z],[x,z+l]];
    return area(q)*area(points)>0?q.reverse():q;
  });
  if(island) islands.push(area(island)*area(points)>0?island.reverse():island);
  const loops=[points,...islands];
  const rails=loops.flatMap((loop,n)=>loop.map(([x,z],k)=>{
    const [bx,bz]=loop[(k+1)%loop.length], dx=bx-x,dz=bz-z;
    const len=Math.hypot(dx,dz), tx=dx/len,tz=dz/len;
    // The seam joining the left and right runs is the flat end cushion.
    return {x,z,bx,bz,tx,tz,nx:-tz,nz:tx,len,loop:n,backstop:n===0&&k===L.length-1};
  }));
  // even samples along the middle, used for aiming and scenery
  const way=[];
  for(let k=1;k<line.length;k++){
    const [ax,az]=line[k-1],[bx,bz]=line[k],n=Math.ceil(Math.hypot(bx-ax,bz-az)/.5);
    for(let j=0;j<n;j++) way.push({x:ax+(bx-ax)*j/n,z:az+(bz-az)*j/n,a:Math.atan2(bx-ax,-(bz-az))});
  }
  const cup=d.path[d.path.length-1], xs=points.map(p=>p[0]), zs=points.map(p=>p[1]);
  const obs=(d.obs||[]).map((o,n)=>{const q=way[Math.floor(o.t*(way.length-1))], rx=Math.cos(q.a), rz=Math.sin(q.a);
    return {k:o.k,u:o.u,x:q.x+rx*o.u,z:q.z+rz*o.u,rx,rz,fx:Math.sin(q.a),fz:-Math.cos(q.a),phase:n*2.1+1.5};});
  if(COURSE===1 && !fork){
    for(const o of obs) if(o.k==="b") o.k="m";
    if(i===0||i===2) obs.push(trackObject("m",0,-5.8,.2+i));
  }
  const result={patch:surfacePatch(way,surfaceZones[COURSE][i]),obs,name:d.name,par:d.par,hw:HW,cup:{x:cup[0],z:cup[1]},line,way,
    points,islands,rails,railHeight:.31,
    xmin:Math.min(...xs),xmax:Math.max(...xs),zmin:Math.min(...zs),zmax:Math.max(...zs),
    hills:((relief[COURSE][i]?[relief[COURSE][i]]:HILLS[i]&&!COURSE?HILLS[i]:null)||[]).map(([x,z,h,R])=>({x,z,h,R})),hz:[],sl:[],wa:0,ws:0,wx:0,wz:0,drops:[]};
  const h=fork?decorateFork(result,fork):addFeatures(result,i);
  h.tee={x:0,z:0};
  if(rules11==="reverse"){
    h.tee=h.cup;h.cup={x:0,z:0};h.way.reverse().forEach(q=>q.a+=Math.PI);
    h.obs=h.obs.filter(o=>o.k!=="rift"&&o.k!=="ramp");
    h.tip="Return to the old tee. Read the slope in reverse.";
    if(h.fork)h.fork={...h.fork,tip:h.tip};
  }
  if(rules11==="champion"){
    // Synchronise the two gates on a shared phase. Leave a playable outside lane.
    const z=[-4,-4.6,-3.2,-3.15,-2.7,-3.1,-3.8,-4,-3.5][i];
    h.obs.push(trackObject(i%2||!i?"b":"R",0,z,0),trackObject("h",i%2?.96:-.96,z-1.55));
    h.tip="Gold circuit · Time the opening gate and avoid the red pit.";
  }
  return h;
}
function overIsland(points,x,z){
  let inside=false;
  points.forEach(([a,b],i)=>{
    const [u,v]=points[(i+1)%points.length];
    if((b>z)!==(v>z)&&x<a+(z-b)*(u-a)/(v-b))inside=!inside;
  });
  return inside;
}
function insideCourse(x,z) {
  let inside=false;
  for(const r of hole.rails)
    if((r.z>z)!==(r.bz>z) && x<r.x+(z-r.z)*(r.bx-r.x)/(r.bz-r.z)) inside=!inside;
  return inside;
}
function mat(c){return new THREE.MeshLambertMaterial({color:c});}
function flat(geometry,color,y){
  const m=new THREE.Mesh(geometry,mat(color));
  m.rotation.x=-Math.PI/2;
  m.position.y=y;
  return m;
}

// The shot pointer and camera pointers are independent. Releasing a camera
// finger must never fire a shot, even during a pinch or a lost capture.
let shotPointer=null, chargeStart=0, pullStart=null, cancelPending=false;
function haptic(ms){
  if(typeof navigator!=="undefined" && SET.haptics && navigator.vibrate) navigator.vibrate(Array.isArray(ms)?ms.map(n=>Math.round(n*(SET.vibration||1))):Math.round(ms*(SET.vibration||1)));
}
function pullPower(delta){
  const range=Math.max(64,Math.min(164,innerHeight*.32));
  return Math.max(0,Math.min(1,(delta-5)/range));
}
function updateCharge() {
  if(!charging || pullStart) return;
  ct=Math.max(0,(performance.now()-chargeStart)/1000);
  pw=chargePower(ct/(SET.precision?2:1));
}
function press() {
  if(state!=="aim" || charging || !$("panel").hidden) return false;
  chargeStart=performance.now();
  charging=true; cancelPending=false; ct=pw=0;
  return true;
}
function cancelShot() {
  shotPointer=null; charging=false; ct=pw=0; pullStart=null; cancelPending=false;
}
function release() {
  if(state!=="aim" || !charging) return;
  charging=false; pullStart=null;
  if(pw<.04) {pw=0; return;}
  const p=P[turn], s=launchSpeed(pw);
  const t=groundAt(p.x,p.z), dx=Math.sin(aim), dz=-Math.cos(aim);
  const scale=Math.hypot(1,dx*t.dx+dz*t.dz);
  vx=s*dx/scale; vz=s*dz/scale; vy=0;
  p.y=0; p.air=false; p.cup=false;
  p.time=p.still=p.rest=p.soundAt=0;
  shot={x:p.x,z:p.z};
  p.lastHazard=null; haptic(10); p.st++; p.h=aim; state="roll"; hud();
}
const hit=$("hit"), keys={};
function beginPull(e){
  if(shotPointer!==null || !press()) return;
  shotPointer=e.pointerId;
  pullStart={x:e.clientX,y:e.clientY,aim};
}
function movePull(e){
  if(!pullStart||e.pointerId!==shotPointer) return;
  aim=pullStart.aim+(e.clientX-pullStart.x)*.004*(SET.sense||1)*(SET.precision?.25:1);
  pw=pullPower(e.clientY-pullStart.y);
  cancelPending=e.clientY<pullStart.y-18;
}
function endPull(e){
  if(!pullStart||e.pointerId!==shotPointer) return;
  movePull(e);
  if(cancelPending||pw<.04){cancelShot();return;}
  shotPointer=null;pullStart=null;
  release();
}
hit.onpointerdown=e=>{
  if(e.button!==0 || shotPointer!==null) return;
  e.preventDefault();
  if(SET.control==="pull") beginPull(e);
  else if(press()) shotPointer=e.pointerId;
  if(shotPointer===e.pointerId) hit.setPointerCapture(e.pointerId);
};
hit.onpointermove=e=>{
  if(e.pointerId!==shotPointer) return;
  if(pullStart) movePull(e);
  else cancelPending=e.clientY<hit.getBoundingClientRect().top-36;
};
hit.onpointerup=e=>{
  if(pullStart) return endPull(e);
  if(e.pointerId!==shotPointer) return;
  shotPointer=null;
  const rect=hit.getBoundingClientRect();
  if(e.clientY<rect.top-36) return cancelShot();
  updateCharge(); release();
};
hit.onpointercancel=hit.onlostpointercapture=e=>{
  if(e.pointerId===shotPointer) cancelShot();
};
addEventListener("keydown",e=>{
  if(state==="menu" || !$("panel").hidden || /INPUT|SELECT/.test(e.target.tagName)) return;
  if(e.key==="Escape"&&charging){e.stopImmediatePropagation();cancelShot();return;}
  keys[e.key]=1;
  if(e.code==="Space") {
    e.preventDefault();
    if(!e.repeat) press();
  }
});
addEventListener("keyup",e=>{
  keys[e.key]=0;
  if(e.code==="Space" && shotPointer===null && charging) {updateCharge();release();}
});
function resetControls(){
  cancelShot();
  for(const k in keys) delete keys[k];
  touches.clear();
}
addEventListener("blur",resetControls);
document.addEventListener("visibilitychange",()=>{if(document.hidden) resetControls();});

// Shared by both the Node room simulation and each local game.
// p.y is clearance above the turf under the ball. Velocities use world axes.
const GRAV = 9.81, STEP = 1/720;
const MU = {green:.89, rough:2.25, sand:4.6, slick:.27};
function surf(p){
  const patch=hole.patch;
  if(!patch) return "green";
  const dx=p.x-patch.x, dz=p.z-patch.z;
  const lateral=(dx*patch.cos+dz*patch.sin)/patch.width;
  const along=(dz*patch.cos-dx*patch.sin)/patch.length;
  return lateral*lateral+along*along<=1 ? patch.kind : "green";
}
// Seconds since the hole began. Server and clients use it, so obstacles match.
let obsNow=0;
const barAt=o=>{const s=obstacleMotion(o,obsNow).offset;return [o.x+o.rx*s,o.z+o.rz*s];};
// One-way rifts carry velocity through the bend. Both aim and entry
// position matter. Arrive off-centre and the exit putt needs correction.
function featureContact(p,o,dt){
  const dx=p.x-o.x,dz=p.z-o.z;
  if(o.k==="ramp"){
    const lateral=dx*o.rx+dz*o.rz, remaining=-(dx*o.fx+dz*o.fz);
    const approach=vx*o.fx+vz*o.fz;
    if(p.air||p.y>.001||Math.abs(lateral)>o.half||remaining<0||remaining>=approach*dt||approach<2.15)return;
    vy=Math.min(4.4,approach*.65);
    p.air=true; p.y=.006;
    beep(205,.18,SET.sfx*.55,"sine",510);
    return;
  }
  const r=Math.hypot(dx,dz);
  if(o.k==="rift"){
    if(p.y>.12||r>o.radius||vz>=0)return;
    const e=o.exit, speed=Math.hypot(vx,vz), s=Math.min(6.6,speed*.86);
    const offset=(p.x*o.z-p.z*o.x)/Math.hypot(o.x,o.z);
    const yaw=-offset*.36, forward=s*Math.cos(yaw), side=s*Math.sin(yaw);
    p.x=e.x;p.z=e.z;p.y=vy=0;p.air=false;
    vx=e.dx*forward-e.dz*side;vz=e.dz*forward+e.dx*side;
    p.h=Math.atan2(vx,-vz);
    beep(322,.35,SET.sfx*.64,"sine",1285);
    return;
  }
  const reach=o.radius+BALL;
  if(p.y>.32||r>=reach)return;
  const nx=r?dx/r:1,nz=r?dz/r:0, vn=vx*nx+vz*nz;
  p.x=o.x+nx*(reach+.00001);p.z=o.z+nz*(reach+.00001);
  if(vn>=0)return;
  const impulse=-vn+Math.min(8.1,Math.max(1.6,-vn*1.09));
  vx+=nx*impulse;vz+=nz*impulse;
  if(p.time>=(p.soundAt||0)){
    beep(780,.21,SET.sfx*.55,"triangle",350);
    beep(1560,.13,SET.sfx*.19,"sine",760);
    p.soundAt=p.time+.08;
  }
}
function obstacles(p,dt){
  for(const o of hole.obs){
    if(o.k==="spring"||o.k==="ramp"||o.k==="rift"){featureContact(p,o,dt);continue;}
    if(o.k!=="m" && p.y>=.15) continue;
    const at=o.k==="b"||o.k==="m"?barAt(o):[o.x,o.z], dx=p.x-at[0], dz=p.z-at[1];
    const u=dx*o.rx+dz*o.rz, f=dx*o.fx+dz*o.fz;
    if(o.k==="h"){if(Math.hypot(dx,dz)<.55){offCourse(p,"Hazard! Try again");return true;}}
    else if(o.k==="X"||o.k==="P"){
      if(p.y<.03&&Math.abs(f)<GAP_DEPTH&&Math.abs(u)<2){
        if(o.k==="P"&&Math.abs(u-obstacleMotion(o,obsNow).offset)<DECK_HALF)continue;
        offCourse(p,"Into the chasm!");return true;
      }
    }
    else if(o.k==="R"){
      const t=rotorAngle(o,obsNow),ax=Math.cos(t),az=Math.sin(t);
      const l=Math.max(-ARM_HALF,Math.min(ARM_HALF,dx*ax+dz*az)),ex=dx-ax*l,ez=dz-az*l,d=Math.hypot(ex,ez),reach=BALL+ARM_RADIUS;
      if(d<reach){
        const nx=d?ex/d:-az,nz=d?ez/d:ax;
        p.x+=nx*(reach-d);p.z+=nz*(reach-d);
        const rel=(vx+az*l*1.1)*nx+(vz-ax*l*1.1)*nz;
        if(rel<0){vx-=1.6*rel*nx;vz-=1.6*rel*nz;}
        if(!insideCourse(p.x,p.z))rail(p);
      }
    }
    else if(o.k==="c"){if(Math.abs(u)<.6&&Math.abs(f)<.7){vx+=o.fx*3.2*dt;vz+=o.fz*3.2*dt;}}
    else if(o.k==="f"){if(Math.abs(u)<HW&&Math.abs(f)<.55){vx+=o.rx*1.7*dt;vz+=o.rz*1.7*dt;}}
    else {
      const cart=o.k==="m";
      const a=Math.abs(u)-(cart?CART.halfWidth:.45), b=Math.abs(f)-(cart?CART.halfDepth:.12);
      if(a<BALL&&b<BALL){ // push out of the nearest face and bounce
        const side=a>b, sg=Math.sign(side?u:f)||1, nx=(side?o.rx:o.fx)*sg, nz=(side?o.rz:o.fz)*sg;
        const push=BALL-(side?a:b); p.x+=nx*push; p.z+=nz*push;
        const relative=vx*nx+vz*nz-obstacleMotion(o,obsNow).speed*(nx*o.rx+nz*o.rz);
        if(relative<0){
          const response=1+(cart?.51:.62)*Math.min(1,.65-relative);
          vx-=response*relative*nx;
          vz-=response*relative*nz;
          if(relative<-.35 && p.time>=(p.soundAt||0)){
            beep(cart?620:330,.13,SET.sfx*.35,"triangle",cart?140:95);
            p.soundAt=p.time+.08;
          }
        }
        if(!insideCourse(p.x,p.z)) rail(p);
      }
    }
  }
  return false;
}
function settle() {
  const p=P[turn];
  vx=vy=vz=p.time=p.still=0;
  p.air=p.cup=false;
  if(!p.done) p.y=0;
  if(p.st>=strokeLimit && !p.done) {
    p.done=true; p.outcome="limit";
    toast("Stroke limit · scored "+(strokeLimit+1));
  }
  nextTurn();
}
// Solve sphere vs. the inner rail segments, including their rounded ends.
// Height above the rail shortens the horizontal reach of the ball.
function rail(p) {
  const high=Math.max(0,p.y+BALL-hole.railHeight);
  if(high>=BALL) return;
  for(let pass=0;pass<3;pass++) {
    let contact=false;
    for(const r of hole.rails) {
      const x=p.x-r.x, z=p.z-r.z;
      const along=Math.max(0,Math.min(r.len,x*r.tx+z*r.tz));
      const dx=x-along*r.tx,dz=z-along*r.tz;
      const d2=dx*dx+dz*dz+high*high;
      if(d2>=BALL*BALL) continue;
      const d=Math.sqrt(d2);
      const nx=d>1e-9?dx/d:r.nx,nz=d>1e-9?dz/d:r.nz,ny=d>1e-9?high/d:0;
      const push=BALL-d+1e-6;
      p.x+=nx*push;p.z+=nz*push;p.y+=ny*push;
      contact=true;
      const vn=vx*nx+vz*nz+vy*ny;
      if(vn>=0)continue;
      // Preserve speed on a thin skim. Firmer impacts compress the cushion.
      if(!r.backstop&&vn<-.3)p.banks=(p.banks||0)+1;
      const e=cushionBounce(r,vn),slip=cushionSlip(vn);
      if(p.spin)p.spin*=-.48;
      vx=(vx-vn*nx)*slip-e*vn*nx;
      vz=(vz-vn*nz)*slip-e*vn*nz;
      vy=(vy-vn*ny)*slip-e*vn*ny;
      if(vn<-.27 && p.time>=(p.soundAt||0)) {
        beep(240-6*Math.min(14,-vn),.09,SET.sfx*Math.min(.8,-vn*.16),"triangle",84);
        p.soundAt=p.time+.055;
      }
    }
    if(!contact)break;
  }
}
// Put the ball back where it was resting before this stroke.
function respawn(p,why) {
  p.x=shot.x; p.z=shot.z; p.y=0; p.out=0; p.lastHazard=why;
  settle();
}
function offCourse(p,why) {
  toast(why,1200);
  respawn(p,why);
}
// Over the barrier: the ball keeps flying for a moment before it comes back.
const OOB="Out of bounds", OOB_TIME=1.3, SPLASH=-.75;
function flyOut(p,dt) {
  p.out+=dt;
  if(p.y>SPLASH){
    const from=groundAt(p.x,p.z);
    p.x+=vx*dt; p.z+=vz*dt;
    p.y+=from.floor-groundAt(p.x,p.z).floor+vy*dt-.5*GRAV*dt*dt;
    vy-=GRAV*dt;
    if(p.y<=SPLASH){p.y=SPLASH; vx=vy=vz=0; beep(150,.18,SET.sfx*.4,"sine",55);}
  }
  if(p.out>=OOB_TIME) respawn(p,OOB);
}

// The nearest point on the circular lip is the contact point above grade.
// Below grade, only the cylinder wall can push the ball sideways.
function lip(p,dt,r) {
  p.cup=true;
  p.air=false;
  const height=p.y+BALL, up=Math.max(0,height), gap=CR-r;
  const d=Math.hypot(gap,up);
  if (r>0 && d<BALL) {
    const nx=(hole.cup.x-p.x)/r*gap/d, ny=up/d, nz=(hole.cup.z-p.z)/r*gap/d;
    p.x+=nx*(BALL-d); p.z+=nz*(BALL-d); p.y+=ny*(BALL-d);
    const hit=-(vx*nx+vy*ny+vz*nz);
    if(hit>0) {
      const bounce=hit<.2 ? 0 : height>0 ? .59*Math.min(1,.55+hit*.45) : .38;
      const grip=1-Math.min(.13,hit*.036);
      vx=(vx+hit*nx)*grip+hit*bounce*nx;
      vy=(vy+hit*ny)*grip+hit*bounce*ny;
      // The padded upper lip deadens upward kicks. Keep the horizontal
      // rebound, without catapulting a fast rolling putt over the back rail.
      if(height>0 && vy>1.45) vy=1.45+.32*Math.tanh((vy-1.45)/.32);
      vz=(vz+hit*nz)*grip+hit*bounce*nz;
      if(hit>.5 && p.time>(p.soundAt||0)) {
        beep(height>0?790:460,.11,SET.sfx*Math.min(.9,hit/3),"triangle",200);
        p.soundAt=p.time+.08;
      }
    }
  }
  // Require the whole sphere below the rim before awarding a stroke result.
  if(!p.done && p.y<=-2*BALL && vy<0) {
    p.done=true; p.outcome="holed"; p.rest=0;
    toast(p.st===1?"Hole in one!":p.name+" sinks it in "+p.st,1300);
  }
  if(p.y<=-DEPTH) {
    p.y=-DEPTH;
    if(vy<-1) beep(320,.12,SET.sfx*.5,"triangle",105);
    vy=vy<-.5 ? -vy*.21 : 0;
    vx*=.85; vz*=.85;
  }
  if(p.done && (p.rest+=dt)>.9) settle();
}
function land(p,t) {
  const sf=surf(p);
  p.y=0;
  const nx=-t.dx/t.s, ny=1/t.s, nz=-t.dz/t.s;
  const v=-(nx*vx+ny*vy+nz*vz);
  if(v<0) return;
  const sand=sf==="sand", rough=sf==="rough";
  const bounce=sand || v<.85 ? 0 : v*(rough?.18:.35);
  const keep=sand?.3:1-Math.min(rough?.52:.32,v*.05);
  vx=(vx+v*nx)*keep+bounce*nx;
  vz=(vz+v*nz)*keep+bounce*nz;
  vy=(vy+v*ny)*keep+bounce*ny;
  p.air=bounce>0;
  if(!p.air) vy=0;
  if(v>1) beep(155,.08,SET.sfx*Math.min(.7,v/10),"sine",67);
}
function physics(dt) {
  const p=P[turn], from=groundAt(p.x,p.z);
  p.time=(p.time||0)+dt;
  if(p.out) return flyOut(p,dt);
  if(!p.cup && p.time>20 && !p.air) return settle();
  if(!p.cup && (p.y||0)<.55 && obstacles(p,dt)) return;
  if(p.air || p.cup) {
    if(!p.cup && p.y>.05) {
      vx+=hole.wx*.25*dt; vz+=hole.wz*.25*dt;
    }
    p.x+=vx*dt; p.z+=vz*dt;
    const to=groundAt(p.x,p.z);
    p.y+=from.floor-to.floor+vy*dt-.5*GRAV*dt*dt;
    vy-=GRAV*dt;
    if(!p.cup){
      if(!insideCourse(p.x,p.z) && !(p.y>hole.railHeight && hole.islands.some(poly=>overIsland(poly,p.x,p.z)))) {
        p.out=dt; p.cup=false; p.air=true; toast(OOB,OOB_TIME*1000); return;
      }
      rail(p);
    }
    const r=Math.hypot(p.x-hole.cup.x,p.z-hole.cup.z);
    if(r<CR && (p.cup || p.y<=0)) return lip(p,dt,r);
    if(p.cup) {
      p.cup=false;
      if(p.y>0 && vy>.25) toast("Lip out!",650);
    }
    p.air=true;
    if(p.y<=0) land(p,to);
    return;
  }
  const sf=surf(p);

  // I=2/5 m r² for a solid sphere. Apply tangential gravity before
  // resistance even when velocity reaches zero at the top of a climb.
  const accel=-(5/7)*GRAV/(from.s*from.s);
  vx+=accel*from.dx*dt; vz+=accel*from.dz*dt;
  const rise=vx*from.dx+vz*from.dz, speed=Math.hypot(vx,vz,rise);
  // A short contact impulse decays as the ball transitions to pure rolling.
  const grip=Math.exp(-2.5*p.time)*(sf==="slick"?.42:sf==="sand"?1.4:1);
  const loss=MU[sf]/from.s+.006*speed*speed+(p.brake||0)*grip*5;
  if(p.spin&&p.time<3){
    const a=p.spin*.46*dt*grip,c=Math.cos(a),s=Math.sin(a),old=vx;
    vx=c*old-s*vz;vz=s*old+c*vz;
  }
  const s=Math.max(0,speed-loss*dt), k=speed?s/speed:0;
  vx*=k; vz*=k;
  p.x+=vx*dt; p.z+=vz*dt;
  rail(p);
  const to=groundAt(p.x,p.z), tangent=vx*to.dx+vz*to.dz;
  const r=Math.hypot(p.x-hole.cup.x,p.z-hole.cup.z);
  if(r<CR || rise*k-tangent>GRAV*dt*1.01) {
    // No pulling force over convex ground. Continue along the tangent.
    p.cup=r<CR; p.air=!p.cup; p.still=0;
    vy=rise*k;
    p.y=Math.max(0,from.floor+vy*dt-to.floor);
    return;
  }
  if(from.s>1 || to.s>1) {
    const adjust=Math.hypot(vx,vz,rise*k)/(Math.hypot(vx,vz,tangent)||1);
    vx*=adjust; vz*=adjust;
  }
  p.y=vy=0;
  if(s>.1) p.h=Math.atan2(vx,-vz);
  const hold=(5/7)*GRAV*Math.hypot(to.dx,to.dz)<=MU[sf]+.001;
  // On a slope too steep for rolling resistance, allow the ball to roll back.
  p.still=s<.018 && hold ? (p.still||0)+dt : 0;
  if(p.still>.11){
    // A ball cannot park on the live rails while the player aims.
    for(const o of hole.obs) if(o.k==="m"){
      const lateral=(p.x-o.x)*o.rx+(p.z-o.z)*o.rz;
      const forward=(p.x-o.x)*o.fx+(p.z-o.z)*o.fz;
      const clearance=CART.halfDepth+BALL+.025;
      if(Math.abs(lateral)<CART.travel+CART.halfWidth+BALL && Math.abs(forward)<clearance){
        const offset=(forward>0?clearance:-clearance)-forward;
        p.x+=o.fx*offset;
        p.z+=o.fz*offset;
        rail(p);
      }
    }
    settle();
  }
}

// One analytic height field for rendering, roll, flight and online contacts.
const BR=BALL, CR=.233, DEPTH=.48; // cup keeps its original size
const plane=Object.freeze({y:0,dx:0,dz:0,s:1,floor:0});
function groundAt(x,z) {
  let y=0, dx=0, dz=0;
  for(const q of hole.hills) {
    const a=x-q.x, b=z-q.z, rr=q.R*q.R;
    const u=1-(a*a+b*b)/rr;
    if(u<=0) continue;
    const f=q.h*u*u;
    y+=f*u; dx-=6*a*f/rr; dz-=6*b*f/rr;
  }
  for(const [z0,h] of hole.drops||[]){
    const u=Math.max(0,Math.min(1,(z-z0+1)/2));
    y+=h*u*u*(3-2*u); dz+=h*3*u*(1-u);
  }
  if(!y&&!dz) return plane;
  const s=Math.hypot(1,dx,dz);
  return {y,dx,dz,s,floor:y+BALL*(s-1)};
}
function H0(x,z) { return groundAt(x,z).y; }
function grad(x,z) { const t=groundAt(x,z); return [t.dx,t.dz]; }

// Terrain and rolling contact are defined in 23-pro-physics.js.

var toast, beep, hud, nextTurn;
  var SET={sfx:0}, cur; toast=beep=hud=function(){}; nextTurn=function(){cur.moving=false};
  function use(p){cur=p;P=[p];turn=0;vx=p.vx;vy=p.vy;vz=p.vz;shot=p.shot}
  function keep(p){p.vx=vx;p.vy=vy;p.vz=vz}
  function constrain(p){use(p);rail(p);keep(p)}
  function clock(t){obsNow=t}
  function course(i,seed,c=0,limit=DEFAULT_LIMIT,variant="classic"){rules11=variant;strokeLimit=limit;obsNow=0;setCourse(c);H=i;hole=mkHole(i);return hole}
  function hitBall(p,a,power,spin=0,brake=0){p.spin=spin;p.brake=brake;use(p);aim=a;pw=power;state="aim";charging=true;release();p.shot=shot;p.moving=true;keep(p)}
  function stepBall(p,steps=12){
    // Each player gets the same interval. Sample moving geometry on every
    // substep and restore the start for the next player in this server tick.
    const start=obsNow;
    use(p);
    for(let i=0;i<steps&&p.moving;i++){
      obsNow=start+(i+1)*STEP;
      physics(STEP);
    }
    obsNow=start;
    keep(p);
  }
  return {score:strokeScore, surface:surf, constrain, course, clock, hit:hitBall, step:stepBall, height:H0, BALL};
  })();
