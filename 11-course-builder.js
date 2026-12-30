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
