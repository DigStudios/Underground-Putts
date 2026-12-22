const rng = (s) => () => (
  (s = Math.imul(s ^ (s >>> 15), 1 | s)),
  (s = (s + Math.imul(s ^ (s >>> 7), 61 | s)) ^ s),
  ((s ^ (s >>> 14)) >>> 0) / 4294967296
);
// Caves. All coordinates in metres. Each hole is a centre line from tee to cup;
// bends are rounded and both cushions are offset from it, so every hole shares
// the same width, rails and physics.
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
// b = moving barrier, c = conveyor, h = water or lava, f = steam vent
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
  ["Ember Door","0,0 0,-11","h:.45:-.9 h:.6:.9"],
  ["Steam Alley","0,0 0,-18","f:.35 f:.65"],
  ["Lava Elbow","0,0 0,-9 8,-11","h:.4:.9 b:.65"],
  ["Cinder Snake","0,0 0,-7 -6,-11 0,-17 0,-23","h:.4:-.9 f:.6"],
  ["The Crucible","0,0 0,-20","c:.18 h:.45:.9 b:.6 h:.75:-.9"],
  ["Obsidian Hook","0,0 0,-10 -9,-10","f:.35 h:.65:.9 b:.8"],
  ["Magma Stair","0,0 0,-8 6,-12 6,-18 0,-23","c:.15 h:.45:-.9 b:.7"],
  ["Ash Horseshoe","0,0 0,-11 -7,-13 -10,-5","b:.35 h:.55:.9 b:.75"],
  ["Heart of the Earth","0,0 0,-9 7,-13 7,-20 0,-26 0,-30","c:.12 b:.3 h:.5:.9 f:.65 b:.82"]])}];
let COURSE=0;
function setCourse(c){COURSE=COURSES[c]?c:0;HOLES=COURSES[COURSE].holes;}
// Gentle mounds [x,z,height,radius] and rock islands [x,z,halfWidth,halfLength].
// Hole 1 stays flat and open.
const HILLS={1:[[0,-4,.17,1.6]],2:[[4,-9,.2,1.7]],3:[[-4,-9,-.16,1.7]],4:[[6,-15.5,-.15,1.6]],
  5:[[0,-3.8,-.17,1.7],[-6,-15.5,.18,1.7]],6:[[0,-4,.2,1.7],[3,-14,-.15,1.6]],7:[[0,-6,.2,1.8]],8:[[7,-15.5,.19,1.7]]};
const ISLANDS={4:[[0,-4.6,.38,.8]],6:[[0,-19.3,.35,.55]],8:[[0,-4.5,.42,.9]]};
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
  const points=[...L,...R.reverse()];
  // islands wind the opposite way to the outline so their normals face the grass
  const area=q=>q.reduce((s,[x,z],k)=>{const [u,v]=q[(k+1)%q.length];return s+x*v-u*z;},0);
  const islands=((COURSE?null:ISLANDS[i])||[]).map(([x,z,w,l])=>{
    const q=[[x-w,z],[x,z-l],[x+w,z],[x,z+l]];
    return area(q)*area(points)>0?q.reverse():q;
  });
  const loops=[points,...islands];
  const rails=loops.flatMap((loop,n)=>loop.map(([x,z],k)=>{
    const [bx,bz]=loop[(k+1)%loop.length], dx=bx-x,dz=bz-z;
    const len=Math.hypot(dx,dz), tx=dx/len,tz=dz/len;
    return {x,z,bx,bz,tx,tz,nx:-tz,nz:tx,len,loop:n};
  }));
  // even samples along the middle, used for aiming and scenery
  const way=[];
  for(let k=1;k<line.length;k++){
    const [ax,az]=line[k-1],[bx,bz]=line[k],n=Math.ceil(Math.hypot(bx-ax,bz-az)/.5);
    for(let j=0;j<n;j++) way.push({x:ax+(bx-ax)*j/n,z:az+(bz-az)*j/n,a:Math.atan2(bx-ax,-(bz-az))});
  }
  const cup=d.path[d.path.length-1], xs=points.map(p=>p[0]), zs=points.map(p=>p[1]);
  const obs=(d.obs||[]).map((o,n)=>{const q=way[Math.floor(o.t*(way.length-1))], rx=Math.cos(q.a), rz=Math.sin(q.a);
    return {k:o.k,x:q.x+rx*o.u,z:q.z+rz*o.u,rx,rz,fx:Math.sin(q.a),fz:-Math.cos(q.a),phase:n*2.1+1.5};});
  return {obs,name:d.name,par:d.par,hw:HW,cup:{x:cup[0],z:cup[1]},line,way,
    points,islands,rails,railHeight:.31,
    xmin:Math.min(...xs),xmax:Math.max(...xs),zmin:Math.min(...zs),zmax:Math.max(...zs),
    hills:((COURSE?null:HILLS[i])||[]).map(([x,z,h,R])=>({x,z,h,R})),hz:[],sl:[],wa:0,ws:0,wx:0,wz:0};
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
