const rng = (s) => () => (
  (s = Math.imul(s ^ (s >>> 15), 1 | s)),
  (s = (s + Math.imul(s ^ (s >>> 7), 61 | s)) ^ s),
  ((s ^ (s >>> 14)) >>> 0) / 4294967296
);
// Crystal Hollow. All coordinates in metres. Vertices describe the actual
// cushion faces; rails and collision segments use these same endpoints.
function mkHole() {
  const points=[
    [-1.12,1.25],[-1.68,.69],[-1.68,-8.1],[-2.32,-8.88],
    [-2.32,-11.24],[-1.41,-12.15],[1.41,-12.15],[2.32,-11.24],
    [2.32,-8.88],[1.68,-8.1],[1.68,.69],[1.12,1.25]
  ];
  const rails=points.map(([x,z],i)=>{
    const [bx,bz]=points[(i+1)%points.length], dx=bx-x,dz=bz-z;
    const len=Math.hypot(dx,dz), tx=dx/len,tz=dz/len;
    return {x,z,bx,bz,tx,tz,nx:-tz,nz:tx,len};
  });
  return {name:"Crystal Hollow",len:10.35,hw:2.32,par:2,cup:{x:0,z:-10.35},
    points,rails,railHeight:.31, zmin:-12.15,zmax:1.25,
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
