// 20-graphics.js - Cartoon graphics: textures, scenery, sky, shadows, rolling ball, particles
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TEX = {};
function paint(key, size, draw, rx = 1, ry = 1) {
  if (!TEX[key]) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    draw(c.getContext("2d"), size);
    TEX[key] = c;
  }
  const t = new THREE.CanvasTexture(TEX[key]);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  return t;
}
function add(geo, m, x, y, z, parent = world, shadow = true) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = shadow;
  o.receiveShadow = true;
  parent.add(o);
  return o;
}
// A single static triangle batch for the rock faces, timberwork, crystals
// and lights. The scenery never changes the playable surface.
let flag,pole,clock=0,sparks,halos;
function batch(){
  const pos=[], rgb=[];
  function tri(a,b,c,ca,cb=ca,cc=ca){
    pos.push(...a,...b,...c);
    for(const k of [ca,cb,cc])rgb.push(k.r,k.g,k.b);
  }
  function solid(g,x,y,z,rx,ry,rz,sx,sy,sz,color,lit=true){
    const m=new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V(sx,sy,sz));
    const v=g.attributes.position,ix=g.index;
    const point=i=>V().fromBufferAttribute(v,ix?ix.getX(i):i).applyMatrix4(m);
    const base=new THREE.Color(color);
    for(let i=0;i<(ix?ix.count:v.count);i+=3){
      const a=point(i),b=point(i+1),c=point(i+2);
      const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      const tint=base.clone().multiplyScalar(lit?.8+.29*n.y+.12*n.z-.13*n.x:1);
      tri(a.toArray(),b.toArray(),c.toArray(),tint);
    }
  }
  function mesh(){
    const g=new THREE.BufferGeometry();
    g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute("color",new THREE.Float32BufferAttribute(rgb,3));
    const m=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
    world.add(new THREE.Mesh(g,m));
  }
  return {tri,solid,mesh};
}
// Subdivide the actual polygon only around authored slopes. Adjacent faces
// share the same midpoint samples and the renderer uses the simulation height.
function terrainMesh(h,base){
  if(!h.hills.length)return base;
  const a=base.attributes.position,ix=base.index.array,out=[];
  const point=i=>[a.getX(i),-a.getY(i)];
  const emit=(a,b,c)=>{
    const near=h.hills.some(({x,z,R})=>x+R>=Math.min(a[0],b[0],c[0])&&x-R<=Math.max(a[0],b[0],c[0])&&z+R>=Math.min(a[1],b[1],c[1])&&z-R<=Math.max(a[1],b[1],c[1]));
    if(near){
      const len=(p,q)=>(p[0]-q[0])**2+(p[1]-q[1])**2;
      const ab=len(a,b),bc=len(b,c),ca=len(c,a),longest=Math.max(ab,bc,ca);
      if(longest>.026){
        if(longest===bc)[a,b,c]=[b,c,a];else if(longest===ca)[a,b,c]=[c,a,b];
        const m=[(a[0]+b[0])*.5,(a[1]+b[1])*.5];
        emit(a,m,c);emit(m,b,c);return;
      }
    }
    for(const [x,z] of [a,b,c])out.push(x,-z,H0(x,z));
  };
  for(let i=0;i<ix.length;i+=3)emit(point(ix[i]),point(ix[i+1]),point(ix[i+2]));
  base.dispose();
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(out,3));
  geo.setAttribute("uv",new THREE.BufferAttribute(new Float32Array(out.length*2/3),2));
  const colors=[];
  for(let i=0;i<out.length;i+=3){
    const t=groundAt(out[i],-out[i+1]);
    const light=(1+.72*t.dx-.85*t.dz)/t.s;
    colors.push(light,light,light);
  }
  geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  return geo;
}

function felt(h){
  // ShapeGeometry uses (x,-z) in local space. The outline exactly matches
  // the inside rail edges, including the four chamfered end corners.
  const shape=new THREE.Shape(h.points.map(([x,z])=>new THREE.Vector2(x,-z)));
  const geo=terrainMesh(h,new THREE.ShapeGeometry(shape)), D=h.zmax-h.zmin, W=h.xmax-h.xmin, X0=h.xmin;
  const a=geo.attributes.position, uv=geo.attributes.uv;
  for(let i=0;i<a.count;i++) uv.setXY(i,(a.getX(i)-X0)/W,(a.getY(i)+h.zmax)/D);
  const c=document.createElement("canvas");
  const ppm=Math.min(140,({low:768,medium:1280,high:2048}[SET.quality]||1536)/Math.max(W,D));
  c.width=Math.ceil(W*ppm); c.height=Math.ceil(D*ppm);
  const ctx=c.getContext("2d"),rand=rng(8873);
  ctx.scale(c.width/W,c.height/D);ctx.translate(-X0,-h.zmin);
  ctx.fillStyle="#258962";ctx.fillRect(X0,h.zmin,W,D);
  for(let i=Math.floor(X0/.83);i*.83<h.xmax;i++)for(let j=Math.floor(h.zmin/.83);j*.83<h.zmax;j++){
    ctx.fillStyle=(i+j)&1?"#43b679":"#37aa71";
    ctx.fillRect(i*.83,j*.83,.84,.84);
  }
  for(let i=0;i<(SET.quality==="low"?6000:19000);i++){
    ctx.fillStyle=i%2?"#09312012":"#fffdbc18";
    ctx.fillRect(rand()*W+X0,rand()*D+h.zmin,.009,.019);
  }
  function light(x,z,r,col) {
    const g=ctx.createRadialGradient(x,z,0,x,z,r);
    g.addColorStop(0,col);g.addColorStop(1,"#092e3100");
    ctx.fillStyle=g;ctx.fillRect(x-r,z-r,r*2,r*2);
  }
  h.way.forEach((q,i)=>i%7===0&&light(q.x,q.z,2.4,"#d6ff8620"));
  light(h.cup.x,h.cup.z,2.8,"#d6ff862d");
  for(const r of h.rails){
    ctx.save();ctx.translate(r.x,r.z);ctx.rotate(Math.atan2(r.tz,r.tx));
    const shade=ctx.createLinearGradient(0,0,0,.46);
    shade.addColorStop(0,"#022641ad");shade.addColorStop(.3,"#042e3d44");shade.addColorStop(1,"#06254200");
    ctx.fillStyle=shade;ctx.fillRect(-.01,0,r.len+.02,.46);
    ctx.fillStyle="#cbefa260";ctx.fillRect(.04,.085,r.len-.08,.012);
    ctx.restore();
  }
  ctx.lineWidth=.02;ctx.strokeStyle="#eaffbfaf";
  ctx.beginPath();ctx.arc(0,0,.39,0,Math.PI*2);ctx.stroke();
  for(const side of [-1,1]){
    ctx.beginPath();ctx.moveTo(side*.52,0);ctx.lineTo(side*1.14,0);ctx.stroke();
  }
  h.way.forEach((q,i)=>{
    if(i<6 || i%6 || Math.hypot(q.x-h.cup.x,q.z-h.cup.z)<2)return;
    ctx.save();ctx.translate(q.x,q.z);ctx.rotate(q.a);
    for(const s of [-1.3,1.3]){ctx.beginPath();ctx.moveTo(s-.09,.08);ctx.lineTo(s,0);ctx.lineTo(s+.09,.08);ctx.stroke();}
    ctx.restore();
  });
  const map=new THREE.CanvasTexture(c);
  map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const turf=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map,vertexColors:!!geo.attributes.color,stencilWrite:true,stencilRef:1,stencilFunc:THREE.NotEqualStencilFunc}));
  turf.rotation.x=-Math.PI/2;world.add(turf);
}
function build(h) {
  for(const b of bits)disposeTree(b.m);bits=[];
  disposeTree(world);world=new THREE.Group();
  reveal=SET.calm||state==="menu"&&!net.on?0:1;
  $("intro").hidden=!reveal;
  if(reveal)$("intro").innerHTML=`${H+1} · ${esc(h.name)}<small>${esc(h.tip)}</small>`;
  focus=orbit=0;resetControls();
  scene.add(world);felt(h);
  buildObstacles(h);
  const rand=rng(7071), cave=batch(), trim=batch(), lights=[], cube=new THREE.BoxGeometry();
  const {at,end}=dressCavern(h,cave,lights);
  // Gold-trimmed wooden cushions, built as continuous mitred strips so
  // neighbouring segments never overlap (overlaps shimmer while moving).
  const R=h.rails, miter=R.map((r,i)=>{
    const q=R[(i+R.length-1)%R.length];
    let x=-(r.nx+q.nx), z=-(r.nz+q.nz);
    const m=Math.hypot(x,z)||1; x/=m; z/=m;
    const k=1/Math.max(.5,-(x*r.nx+z*r.nz));
    return [x*k,z*k];
  });
  // inner/outer are metres outward from the physics edge
  function strip(y0,y1,inner,outer,color,lit=true){
    const base=new THREE.Color(color);
    R.forEach((r,i)=>{
      const j=(i+1)%R.length;
      const P=(k,o,y)=>[R[k].x+miter[k][0]*o,y,R[k].z+miter[k][1]*o];
      const tone=v=>base.clone().multiplyScalar(lit?v:1);
      const quad=(a,b,c,d,col)=>{trim.tri(a,b,c,col);trim.tri(a,c,d,col);};
      quad(P(i,inner,y0),P(j,inner,y0),P(j,inner,y1),P(i,inner,y1),tone(.9+.1*r.nx));
      quad(P(i,outer,y0),P(j,outer,y0),P(j,outer,y1),P(i,outer,y1),tone(.75));
      quad(P(i,inner,y1),P(j,inner,y1),P(j,outer,y1),P(i,outer,y1),tone(1.09));
    });
  }
  strip(-.775,.046,0,.23,0x753e34);
  strip(.046,.236,0,.22,0xb55e34);
  strip(.236,.31,0,.26,0xf7a94e);
  strip(.198,.22,-.006,0,0xffdb7d,false);
  strip(.31,.316,.168,.193,0x9c583d);
  // evenly spaced posts along the whole rail
  let walked=0;
  for(const r of R){
    for(let s=(1.42-walked%1.42)%1.42;s<r.len;s+=1.42){
      const post=(y,pad,len,t,d,color)=>trim.solid(cube,r.x+r.tx*s-r.nx*pad,y,r.z+r.tz*s-r.nz*pad,0,-Math.atan2(r.tz,r.tx),0,len,t,d,color);
      post(.155,.125,.092,.33,.28,0x453148);
      post(.327,.125,.055,.012,.21,0xd89550);
    }
    walked+=r.len;
  }
  cave.mesh();
  trim.mesh();
  cube.dispose();
  // A small retro mine placard floating beneath the crossbeam.
  delete TEX.placard;
  const sign=paint("placard",512,(ctx,s)=>{
    ctx.fillStyle="#5b3029";ctx.fillRect(0,0,s,s);
    ctx.strokeStyle="#ffba57";ctx.lineWidth=11;ctx.strokeRect(7,15,498,482);
    ctx.fillStyle="#ffdf89";ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.scale(1,3.7);ctx.font="900 48px Arial";ctx.fillText(h.name.toUpperCase(),256,71,459);
  });
  const board=new THREE.Mesh(new THREE.PlaneGeometry(3.94,.69),new THREE.MeshBasicMaterial({map:sign}));
  {const [x,z]=at(end,0,1.2);board.position.set(x,3.36,z);board.rotation.y=-end.a;}world.add(board);
  const glow=paint("halo",64,(ctx)=>{
    const g=ctx.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,"#ffffffad");g.addColorStop(.32,"#ffffff51");g.addColorStop(1,"#ffffff00");
    ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  });
  function motes(data,size,map,opacity){
    const g=new THREE.BufferGeometry();
    g.setAttribute("position",new THREE.Float32BufferAttribute(data.flatMap(p=>p.slice(0,3)),3));
    g.setAttribute("color",new THREE.Float32BufferAttribute(data.flatMap(p=>new THREE.Color(p[3]).toArray()),3));
    const points=new THREE.Points(g,new THREE.PointsMaterial({size,map,opacity,transparent:true,vertexColors:true,depthWrite:false,blending:THREE.AdditiveBlending}));
    world.add(points);return points;
  }
  halos=motes(lights,2.5,glow,.76);
  sparks=motes(Array.from({length:SET.quality==="low"?24:SET.quality==="medium"?56:94},()=>[(rand()-.5)*8,rand()*4+.26,3-rand()*17,rand()>.5?0xffdb7c:0x66dfff]),.085,glow,.82);
  const pennant=paint("pin",128,(ctx,s)=>{
    for(let i=0;i<6;i++)for(let j=0;j<4;j++){
      ctx.fillStyle=(i+j)%2?"#ff494d":"#fff4c8";
      ctx.fillRect(i*s/6,j*s/4,s/6+.4,s/4+.4);
    }
  });
  pole=add(new THREE.CylinderGeometry(.021,.021,1.76,10),new THREE.MeshBasicMaterial({color:0xffefbf}),h.cup.x,.88,h.cup.z);
  flag=add(new THREE.PlaneGeometry(.67,.44,12,1).translate(.335,0,0),new THREE.MeshBasicMaterial({map:pennant,side:THREE.DoubleSide}),h.cup.x,1.52,h.cup.z);
}
function animateCavern(){
  animateScenery(clock);animateObstacles();
  sparks.position.y=SET.calm?0:Math.sin(clock*.67)*.14;
  halos.material.opacity=SET.calm?.78:.78+.06*Math.sin(clock*2.3);
}

/* ---- ball that really rolls ---- */
function disposeTree(obj){
  if(!obj) return;
  obj.removeFromParent ? obj.removeFromParent() : obj.parent?.remove(obj);
  obj.traverse(m=>{
    m.geometry?.dispose();
    if(m.material){
      m.material.map?.dispose();
      m.material.dispose();
    }
    if(m.isInstancedMesh) m.dispose?.();
  });
}
function updateBall(q,active) {
  const g=q.g, t=groundAt(q.x,q.z), air=q.y||0;
  g.position.set(q.x,BALL+t.floor+air,q.z);
  g.rotation.y=-(active && state==="aim"?aim:q.h);
  const sh=g.userData.sh, normal=V(-t.dx,1,-t.dz).normalize();
  sh.visible=air>-.007 && air<4;
  if(sh.visible){
    const inv=g.quaternion.clone().invert();
    sh.position.copy(normal).multiplyScalar(.004-BALL);
    sh.position.y-=air;
    sh.position.applyQuaternion(inv);
    sh.quaternion.setFromUnitVectors(V(0,0,1),normal).premultiply(inv);
    sh.scale.setScalar(1.45+Math.min(1.3,Math.max(0,air)*.95));
    sh.material.opacity=.94/(1+Math.max(0,air)*2.8);
  }
  const u=g.userData, move=u.last?g.position.clone().sub(u.last):V(0,0,0);
  const d=move.length(), axis=normal.cross(move);
  if(d>.00001 && d<2.2 && axis.lengthSq()>1e-10 && air<.03)
    u.spin.premultiply(new THREE.Quaternion().setFromAxisAngle(axis.normalize(),d/BALL));
  if(!u.last) u.last=g.position.clone(); else u.last.copy(g.position);
  g.children[0].quaternion.copy(g.quaternion).invert().multiply(u.spin);
}
function shadowTexture() {
  return paint("contact",128,(x,s)=>{
    const grad=x.createRadialGradient(64,64,0,64,64,64);
    for(const [t,a] of [[0,.95],[.35,.67],[.7,.24],[1,0]]) grad.addColorStop(t,"rgba(13,30,34,"+a+")");
    x.fillStyle=grad;x.fillRect(0,0,s,s);
  });
}

/* ---- particles ---- */
let bits = [];
function burst(x, z, colors, n, up) {
  if(SET.quality==="low")n=14;
  const m=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.054),new THREE.MeshBasicMaterial(),n);
  m.frustumCulled=false;m.position.set(x,.2,z);scene.add(m);
  const pieces=Array.from({length:n},(_,i)=>{
    m.setColorAt(i,new THREE.Color(colors[i%colors.length]));
    return {v:V(Math.random()*3-1.5,up*(.4+Math.random()),Math.random()*3-1.5),pos:V(0,0,0)};
  });
  bits.push({m,pieces,life:1.4,matrix:new THREE.Matrix4()});
}
const cheered = new WeakSet(), plainTick = tick;

tick = function (dt) {
  clock += dt;
  plainTick(dt);
  if(state==="menu") return;
  if (flag && !SET.calm) {
    const a = flag.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * 7 - clock * 7) * 0.12 * a.getX(i));
    a.needsUpdate = true;
  }
  P.forEach((q) => {
    if(!(q.serverDone??q.done)) cheered.delete(q);
    if ((q.serverDone??q.done) && !cheered.has(q)) { cheered.add(q); if (!SET.calm && q.y<-.2 && Math.hypot(q.x - hole.cup.x, q.z - hole.cup.z) < 0.5) burst(q.x, q.z, [0xff5a5f, 0xffd23f, 0x3bceac, 0x7b8cff], mobileGPU?28:70, 5); }
  });
  bits = bits.filter((b) => {
    b.life -= dt;
    b.pieces.forEach(({pos,v},i)=>{
      v.y-=9*dt;pos.addScaledVector(v,dt);
      b.m.setMatrixAt(i,b.matrix.makeTranslation(pos.x,pos.y,pos.z));
    });
    b.m.instanceMatrix.needsUpdate=true;
    if (b.life > 0) return true;
    disposeTree(b.m);
    return false;
  });
};
