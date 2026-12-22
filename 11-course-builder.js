const rng = (s) => () => (
  (s = Math.imul(s ^ (s >>> 15), 1 | s)),
  (s = (s + Math.imul(s ^ (s >>> 7), 61 | s)) ^ s),
  ((s ^ (s >>> 14)) >>> 0) / 4294967296
);
// Caves. All coordinates in metres. Each hole is a centre line from tee to cup;
// bends are rounded and both cushions are offset from it, so every hole shares
// the same width, rails and physics.
const HOLES=[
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
    hills:[],hz:[],sl:[],wa:0,ws:0,wx:0,wz:0};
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
