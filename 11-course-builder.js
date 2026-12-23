const rng = (s) => () => (
  (s = Math.imul(s ^ (s >>> 15), 1 | s)),
  (s = (s + Math.imul(s ^ (s >>> 7), 61 | s)) ^ s),
  ((s ^ (s >>> 14)) >>> 0) / 4294967296
);
// Paths run from tee through the rounded bends to the cup. Positions, widths
// and depths are in metres. Positive X is right and negative Z is forward.
const zone=(kind,x,z,w,d,extra={})=>({kind,x,z,w,d,...extra});
const mound=(x,z,R,h)=>({x,z,R,h});
const layout=(name,par,path,tip,hz=[],hills=[],width=1.68)=>({
  name,par,path:[[0,0],...path],tip,hz,hills,width
});
const tunnel=(x,z,toX,toZ,a=0,w=.68)=>zone("tunnel",x,z,w,.72,{toX,toZ,a});
const block=(x,z,w,d,angle=0,height=.52)=>zone("block",x,z,w,d,{angle,height});
const CAVES=[
  layout("Crystal Hollow",1,[[0,-10.35]],"A smooth half charge reaches the cup."),
  layout("Quartz Elbow",2,[[0,-7],[5,-12]],"Aim into the far cushion at the bend."),
  layout("Lantern Corner",2,[[0,-9],[8,-9]],"Set up a straight putt from the elbow."),
  layout("Miner's Hook",2,[[0,-9],[-8,-9]],"The dark fringe slows the ball.",
    [zone("rough",1.08,-4.4,1.12,2.4)]),
  layout("Twin Bends",2,[[0,-7],[6,-12],[6,-19]],"Carry a little speed over the rise.",
    [],[mound(0,-3.72,1.6,.19)]),
  layout("Deep Drift",2,[[0,-7],[-6,-12],[-6,-20]],"The shoulder feeds a wide putt back inside.",
    [zone("sand",-7.18,-16.8,.94,1.9)],[mound(.48,-3.7,1.18,.17)]),
  layout("Serpent Seam",2,[[0,-7],[6,-11],[0,-17],[0,-22]],"The angled stone opens a bank to the right.",
    [block(-.77,-6.47,1.1,.26,.75,.32)]),
  layout("Horseshoe",2,[[0,-11],[7,-13],[10,-5]],"The glowing side shaft skips the bend.",
    [tunnel(.97,-6.4,8.8,-8.2,2.78)]),
  layout("The Mother Lode",2,[[0,-8],[7,-12],[7,-19],[0,-25]],"Read the slope before the final switchback.",
    [zone("fair",-.87,-5.27,1.12,1.17)],[mound(7,-15.46,1.55,.23)])
];

// Moving props specify phase in radians and rate in radians per second.
// A channel can have a flush moving deck, or just an exposed gap.
const cart=(z,rate,phase=0,x=0)=>zone("cart",x,z,.9,.61,{travel:.93,rate,phase,height:.69});
const gate=(x,z,rate,phase=0,w=3.32)=>zone("gate",x,z,w,.35,{height:1.02,raise:1.38,rate,phase});
const rotor=(x,z,rate,w=2.46,phase=0)=>zone("rotor",x,z,w,.26,{rate,phase,height:.34});
const gap=(kind,x,z,w,d,deck={},lava=false)=>zone(kind,x,z,w,d,{...deck,lava});
const ferry=(x,z,d,rate,lava=false)=>gap("bridge",x,z,3.35,d,{travel:.89,rate,span:1.45},lava);
const dial=(x,z,rate,phase=0)=>gap("turntable",x,z,3.35,2.32,{rate,phase,span:1.34});
const jet=(kind,x,z,w,d,a=0)=>zone(kind,x,z,w,d,{a});
const MINES=[
  layout("Ore Sorting",2,[[0,-15.8]],"Take the belt on the right or hug the left rail.",
    [block(-.18,-6.3,.48,3.1),jet("belt",.9,-6.3,1.36,3.3),
     zone("fair",-1.16,-6.3,1.33,3.1)],[],1.86),
  layout("Right of Way",2,[[0,-11],[7,-16]],"Watch the cart before crossing the track.",
    [cart(-5.2,1.13)]),
  layout("Shift Change",2,[[0,-10],[-7,-15],[-10,-20]],"Pass under the striped gate as it rises.",
    [gate(0,-4.6,1.24),zone("rough",.91,-7.38,1,1.1)]),
  layout("Bucket Wheel",3,[[0,-13],[8,-13],[14,-19]],"Bank wide of the spinning arm.",
    [rotor(0,-5,.81),jet("boost",1.1,-8,.95,1.45)]),
  layout("Flooded Drift",3,[[0,-14],[-8,-14],[-8,-7]],"Time the sliding planks or lob over the water.",
    [ferry(0,-5.5,2.7,.93),zone("sand",-5,-14.91,1.4,1.12)]),
  layout("Cage Number Six",3,[[0,-10],[5,-16],[5,-24]],"Cross the freight lift when its deck is flush.",
    [gap("lift",0,-4.1,3.35,2.05,{rate:1.24,span:3.26}),cart(-19.6,.92,1,5)]),
  layout("Boiler Bypass",3,[[0,-12],[-6,-18],[-13,-12],[-13,-5]],"The narrow chute to the left skips both belts.",
    [tunnel(-1.13,-4.7,-13,-10,Math.PI,.57),block(-.38,-5,.4,2.65),
     jet("belt",.72,-5,1.64,3.5),jet("belt",-13,-8.4,1.3,2.4,Math.PI)]),
  layout("Broken Trestle",3,[[0,-15],[9,-15],[9,-23]],"Hit the crest with speed to clear the flooded break.",
    [gap("water",0,-6,3.35,1.46),gate(9,-19.53,1.46,1)],[mound(0,-3.7,1.53,.65)]),
  layout("Last Train",4,[[0,-15],[-7,-20],[-7,-29],[1,-33]],"Cross the double track before the lower turn.",
    [cart(-4.2,1.4),cart(-8.13,1.4,Math.PI*.74),rotor(-7,-24.5,-.91),zone("rough",1.09,-11,.9,1.38)])
];
const KINGDOM=[
  layout("The Procession",2,[[0,-18.3]],"Weave through the sentinels or lob over one.",
    [block(-.71,-5,2.26,.7,0,.63),block(.71,-10,2.26,.7,0,.63),
     zone("sand",1.12,-7.65,1.29,2.15)],[],1.88),
  layout("Sun Dial",2,[[0,-12],[-7,-18]],"Cross when the stone deck points down the lane.",
    [dial(0,-5,.59)]),
  layout("The Oracle",3,[[0,-10],[7,-15],[14,-10],[14,-3]],"Aim past the tablet to find the purple seal.",
    [block(.4,-4.8,.37,2.7),tunnel(1.05,-6.25,14,-8,Math.PI,.51),
     zone("rough",-1.18,-6,.85,3.13)], [mound(7,-14.3,1.33,.29)]),
  layout("Royal Aqueduct",3,[[0,-12],[-6,-16],[-6,-27]],"Avoid the canal edge and the crosswind ahead.",
    [gap("water",-.92,-5.1,1.49,3.6),jet("wind",0,-8.26,3.32,1.25,-Math.PI/2),
     ferry(-6,-21.4,2.38,1.17)]),
  layout("The Treasury",3,[[0,-13],[10,-13],[10,-23],[3,-28]],"The gold lane accelerates your bank.",
    [block(.05,-5,.64,4.6),jet("boost",-.93,-5,1.09,2.35),
     zone("sand",1.08,-5,1.06,1.9),gate(10,-18,1.73,2)]),
  layout("Moon Garden",3,[[0,-9],[-6,-14],[-6,-22],[0,-27]],"The outer shoulder bends a shot toward the sand.",
    [zone("sand",-.97,-5.3,1.29,1.25),rotor(-6,-17.7,-1.18,2.68)],
    [mound(.37,-3.25,1.25,.41),mound(-5.96,-20.02,1.48,.38)]),
  layout("The Hourglass",3,[[0,-18],[7,-23],[14,-23]],"Wait for both stone decks to line up.",
    [dial(0,-4.65,.68),dial(0,-10.05,-.68,.5),jet("wind",0,-14.02,3.32,1.32,Math.PI/2)]),
  layout("Queen's Gambit",4,[[0,-13],[-8,-13],[-8,-23],[-1,-29]],"The narrow outside channel conceals a shortcut.",
    [block(.35,-4.6,.38,3.6),gap("water",1.11,-4.48,1.1,.95),
     tunnel(1.11,-7,-8,-20,0,.54),gate(-8,-17.44,1.45),zone("sand",-8.93,-20.49,1.12,1.1)]),
  layout("The Sunken Throne",4,[[0,-14],[7,-20],[7,-30],[0,-35],[-7,-35]],"Clear the moat and follow the turning causeway.",
    [gap("water",0,-6.38,3.35,1.8),rotor(0,-9.84,.94),dial(7,-24.5,.73),
     block(-3,-34.17,.52,1.63)], [mound(0,-3.93,1.52,.67)])
];
const lava=(x,z,d)=>gap("lava",x,z,3.35,d,{},true);
const CORE=[
  layout("First Sparks",2,[[0,-15.6]],"Roll fast up the bright ridge or lob across the fissure.",
    [lava(0,-6.12,1.85)],[mound(0,-3.62,1.52,.68)]),
  layout("Steam Hammer",2,[[0,-13],[6,-19]],"The steam grate sends your ball into the air.",
    [jet("steam",0,-4.31,2.98,1.05),lava(0,-6.68,2.32)]),
  layout("Black Glass",3,[[0,-12],[-8,-12],[-8,-21]],"Thread the narrow strip between the lava shelves.",
    [gap("lava",-.93,-5,1.46,4.4,{},true),gap("lava",1.13,-5,1.06,4.4,{},true),
     rotor(-8,-16.65,1.22)]),
  layout("The Bellows",3,[[0,-16],[7,-20],[7,-27]],"Correct for each gust before the bank.",
    [jet("wind",0,-3.88,3.29,1.41,Math.PI/2),jet("wind",0,-7,3.29,1.41,-Math.PI/2),
     ferry(0,-11.25,2.53,1.18,true)]),
  layout("Basalt Teeth",3,[[0,-14],[-9,-19],[-9,-27]],"Choose a line between the fangs, then carry the second gap.",
    [block(-.895,-4.72,1.45,.69,.11),block(.895,-7.5,1.45,.69,-.11),
     jet("steam",-9,-22.23,2.55,.88),lava(-9,-24.02,1.42)]),
  layout("Magma Express",3,[[0,-17],[8,-17],[8,-9],[15,-9]],"Take the boost straight through the summit.",
    [jet("boost",0,-3.5,1.41,1.82),lava(0,-9.2,2.65),gate(8,-13,1.68,.35)],
    [mound(0,-6.24,1.56,.73)]),
  layout("Firewalker",4,[[0,-15],[-7,-20],[-7,-32],[0,-38]],"Carry speed from the ferry into the steam jump.",
    [ferry(0,-4.9,2.87,1.27,true),jet("steam",0,-8.46,2.2,.89),lava(0,-10.61,1.78),
     rotor(-7,-24.31,-1.22),gate(-7,-28.57,1.89)]),
  layout("Heart of Ash",4,[[0,-14],[7,-21],[14,-14],[14,-3]],"Thread the fiery keyhole to skip the long route.",
    [gap("lava",-.89,-4.55,1.57,1.86,{},true),tunnel(-1,-7,14,-10.42,Math.PI,.58),
     block(.05,-6.72,.52,2.72),rotor(0,-10.42,1.18),ferry(14,-7.43,2.51,1.4,true)]),
  layout("Eruption",5,[[0,-16],[8,-22],[8,-35],[0,-41],[-8,-35],[-8,-26]],"Use the ridge, the steam and the final moving bridge.",
    [lava(0,-6.62,2.24),gate(0,-11.27,1.42),jet("steam",8,-25.64,2.63,1.21),
     lava(8,-28.12,2.33),rotor(8,-31.88,-.93),ferry(-8,-30,2.43,1.28,true)],
    [mound(0,-3.9,1.57,.73)])
];

const COURSES=[
  {name:"Crystal Caves",difficulty:"Beginner",description:"Lantern walks and crystal banks",holes:CAVES},
  {name:"Forgotten Mines",difficulty:"Intermediate",description:"Rail crossings and moving machinery",holes:MINES},
  {name:"The Lost Kingdom",difficulty:"Advanced",description:"Flooded ruins and hidden passages",holes:KINGDOM},
  {name:"The Molten Core",difficulty:"Expert",description:"Lava jumps and shifting platforms",holes:CORE}
];
let courseIndex=0, HOLES=CAVES;
function selectCourse(index=0) {
  courseIndex=Number.isInteger(index)&&COURSES[index]?index:0;
  HOLES=COURSES[courseIndex].holes;
}
const HW=1.68;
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
  const d=HOLES[i]||HOLES[0], HW=d.width, line=centreLine(d.path), L=[], R=[];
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
  const rails=points.map(([x,z],i)=>{
    const [bx,bz]=points[(i+1)%points.length], dx=bx-x,dz=bz-z;
    const len=Math.hypot(dx,dz), tx=dx/len,tz=dz/len;
    return {x,z,bx,bz,tx,tz,nx:-tz,nz:tx,len};
  });
  // even samples along the middle, used for aiming and scenery
  const way=[];
  for(let k=1;k<line.length;k++){
    const [ax,az]=line[k-1],[bx,bz]=line[k],n=Math.ceil(Math.hypot(bx-ax,bz-az)/.5);
    for(let j=0;j<n;j++) way.push({x:ax+(bx-ax)*j/n,z:az+(bz-az)*j/n,a:Math.atan2(bx-ax,-(bz-az))});
  }
  const cup=d.path[d.path.length-1], xs=points.map(p=>p[0]), zs=points.map(p=>p[1]);
  return {name:d.name,par:d.par,hw:HW,cup:{x:cup[0],z:cup[1]},line,way,
    points,rails,railHeight:.31,
    xmin:Math.min(...xs),xmax:Math.max(...xs),zmin:Math.min(...zs),zmax:Math.max(...zs),
    course:courseIndex,tip:d.tip,elapsed:0,hills:d.hills,hz:d.hz,sl:[],wa:0,ws:0,wx:0,wz:0};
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



