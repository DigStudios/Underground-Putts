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
let flag,pole,clock=0,sparks,halos,water,falls,bars=[];
function batch(){
  const pos=[], rgb=[],A=V(),B=V(),C=V(),D=V(),N=V();
  function tri(a,b,c,ca,cb=ca,cc=ca){
    pos.push(...a,...b,...c);
    for(const k of [ca,cb,cc])rgb.push(k.r,k.g,k.b);
  }
  function solid(g,x,y,z,rx,ry,rz,sx,sy,sz,color,lit=true){
    const m=new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V(sx,sy,sz));
    const v=g.attributes.position,ix=g.index;
    const point=(i,tmp)=>tmp.fromBufferAttribute(v,ix?ix.getX(i):i).applyMatrix4(m);
    const base=new THREE.Color(color);
    for(let i=0;i<(ix?ix.count:v.count);i+=3){
      const a=point(i,A),b=point(i+1,B),c=point(i+2,C);
      const n=N.subVectors(b,a).cross(D.subVectors(c,a)).normalize();
      const t=lit?.8+.29*n.y+.12*n.z-.13*n.x:1;
      pos.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
      for(let j=0;j<3;j++)rgb.push(base.r*t,base.g*t,base.b*t);
    }
  }
  function mesh(parent=world){
    const g=new THREE.BufferGeometry();
    g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute("color",new THREE.Float32BufferAttribute(rgb,3));
    const m=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
    parent.add(new THREE.Mesh(g,m));
  }
  return {tri,solid,mesh};
}
// split triangles until they are small enough to bend over the mounds
function fine(g){
  const flatGeo=g.index?g.toNonIndexed():g, v=flatGeo.attributes.position, out=[];
  const split=(a,b,c,n)=>{
    const d=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]), e=[d(a,b),d(b,c),d(c,a)], m=Math.max(...e);
    if(m<(SET.quality==="low"?.58:.35)||n>14){out.push(...a,0,...b,0,...c,0);return;}
    const k=e.indexOf(m), [p,q,r]=k===0?[a,b,c]:k===1?[b,c,a]:[c,a,b], mid=[(p[0]+q[0])/2,(p[1]+q[1])/2];
    split(p,mid,r,n+1);split(mid,q,r,n+1);
  };
  for(let i=0;i<v.count;i+=3) split(...[0,1,2].map(j=>[v.getX(i+j),v.getY(i+j)]),0);
  const res=new THREE.BufferGeometry();
  res.setAttribute("position",new THREE.Float32BufferAttribute(out,3));
  res.setAttribute("uv",new THREE.Float32BufferAttribute(new Float32Array(out.length/3*2),2));
  g.dispose();flatGeo.dispose();
  return res;
}
function felt(h){
  const T=THEMES[COURSE];
  // ShapeGeometry uses (x,-z) in local space. The outline exactly matches
  // the inside rail edges, including the four chamfered end corners.
  const shape=new THREE.Shape(h.points.map(([x,z])=>new THREE.Vector2(x,-z)));
  for(const q of h.islands) shape.holes.push(new THREE.Path(q.map(([x,z])=>new THREE.Vector2(x,-z))));
  const geo=fine(new THREE.ShapeGeometry(shape)), D=h.zmax-h.zmin, W=h.xmax-h.xmin, X0=h.xmin;
  const a=geo.attributes.position, uv=geo.attributes.uv;
  for(let i=0;i<a.count;i++) uv.setXY(i,(a.getX(i)-X0)/W,(a.getY(i)+h.zmax)/D);
  const c=document.createElement("canvas");
  const ppm=Math.min(125,(SET.quality==="low"?768:SET.quality==="auto"||SET.quality==="medium"?1280:2048)/Math.max(W,D));
  c.width=Math.ceil(W*ppm); c.height=Math.ceil(D*ppm);
  const ctx=c.getContext("2d"),rand=rng(8873);
  ctx.scale(c.width/W,c.height/D);ctx.translate(-X0,-h.zmin);
  ctx.fillStyle=T.turf[0];ctx.fillRect(X0,h.zmin,W,D);
  for(let i=Math.floor(X0/.83);i*.83<h.xmax;i++)for(let j=Math.floor(h.zmin/.83);j*.83<h.zmax;j++){
    ctx.fillStyle=(i+j)&1?T.turf[1]:T.turf[2];
    ctx.fillRect(i*.83,j*.83,.84,.84);
  }
  for(let i=0;i<(SET.quality==="low"?4500:SET.quality==="ultra"?36000:12500);i++){
    ctx.fillStyle=i%2?"#09312012":"#fffdbc18";
    ctx.fillRect(rand()*W+X0,rand()*D+h.zmin,.009,.019);
  }
  function light(x,z,r,col) {
    const g=ctx.createRadialGradient(x,z,0,x,z,r);
    g.addColorStop(0,col);g.addColorStop(1,"#092e3100");
    ctx.fillStyle=g;ctx.fillRect(x-r,z-r,r*2,r*2);
  }
  // bake light and shade so mounds and dips read clearly
  for(const q of h.hills){
    const up=q.h>0;
    light(q.x-.35,q.z+(up?-.35:.35),q.R*.8,up?"#f2ffb070":"#04202470");
    light(q.x+.35,q.z+(up?.45:-.45),q.R*.8,up?"#04202460":"#f2ffb055");
  }
  if(h.patch){
    const patch=h.patch;
    const tones={sand:["#d5ac64","#f8d58a"],rough:["#225a33","#65934a"],slick:["#52b8cd","#c3fbff"]};
    const [base,accent]=tones[patch.kind];
    ctx.save();
    ctx.translate(patch.x,patch.z);
    ctx.rotate(Math.atan2(patch.sin,patch.cos));
    ctx.beginPath();
    ctx.ellipse(0,0,patch.width,patch.length,0,0,Math.PI*2);
    ctx.fillStyle=base; ctx.fill();
    ctx.strokeStyle=accent; ctx.lineWidth=.036; ctx.stroke();
    ctx.clip();
    ctx.fillStyle=accent;
    for(let i=0;i<240;i++){
      const u=(rand()*2-1)*patch.width,v=(rand()*2-1)*patch.length;
      ctx.fillRect(u,v,patch.kind==="slick"?.19:.018,patch.kind==="rough"?.053:.012);
    }
    ctx.restore();
  }
  // Paint local pools and lane indicators into the turf's existing texture.
  const lamp=["#5cefff60","#ffb62b77","#5fffd55c","#ff70246e"][COURSE];
  for(let i=4;i<h.way.length;i+=9){
    const q=h.way[i];
    for(const s of [-1,1]) light(q.x+s*Math.cos(q.a)*1.48,q.z+s*Math.sin(q.a)*1.48,2.3,lamp);
  }
  for(const o of h.obs)light(o.x,o.z,1.5,o.k==="h"?"#ff88399e":"#fff39661");
  // Mark the exact boost footprint in surface coordinates, including slopes.
  for(const o of h.obs)if(o.k==="c"){
    ctx.save();ctx.translate(o.x,o.z);ctx.rotate(Math.atan2(o.rz,o.rx));
    ctx.fillStyle="#243343";ctx.fillRect(-.6,-.7,1.2,1.4);
    for(const x of [-.56,.48]){
      ctx.fillStyle="#7f9197";ctx.fillRect(x,-.69,.08,1.38);
      for(let j=0;j<7;j++){ctx.fillStyle="#394354";ctx.fillRect(x,-.68+.2*j,.08,.044);}
    }
    ctx.fillStyle="#ffdc58";
    for(const z of [-.39,0,.39]){
      ctx.beginPath();ctx.moveTo(-.38,z+.08);ctx.lineTo(0,z-.16);
      ctx.lineTo(.38,z+.08);ctx.lineTo(.38,z+.21);ctx.lineTo(0,z-.03);ctx.lineTo(-.38,z+.21);ctx.fill();
    }
    ctx.restore();
  }
  if(h.fork){
    const {side,length,width}=h.fork;
    const chevron=(x,z,angle,color)=>{
      ctx.save();ctx.translate(x,z);ctx.rotate(angle);ctx.fillStyle=color;
      for(const v of [0,.22]){
        ctx.beginPath();ctx.moveTo(-.24,v);ctx.lineTo(0,v-.14);ctx.lineTo(.24,v);
        ctx.lineTo(.24,v+.095);ctx.lineTo(0,v-.04);ctx.lineTo(-.24,v+.095);ctx.fill();
      }
      ctx.restore();
    };
    chevron(0,-2.66,0,"#ffdd70");chevron(0,-length*.36,0,"#ffdd70");
    chevron(side*1.2,-2.65,side*.65,"#d4ffff");
    chevron(side*(width-1.6),-length*.39,0,"#d4ffff");
    chevron(side*(width-1.55),-length*.66,-side*.65,"#d4ffff");
    light(0,-length*.5,2.3,lamp);
  }
  h.way.forEach((q,i)=>i%7===0&&light(q.x,q.z,2.4,"#d6ff8620"));
  floorDetail(ctx,h,light,rand);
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
  for(let i=0;i<a.count;i++) a.setZ(i,H0(a.getX(i),-a.getY(i)));
  const map=new THREE.CanvasTexture(c);
  map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  geo.computeVertexNormals();
  const turf=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({map,color:0xa5a8b5,stencilWrite:true,stencilRef:1,stencilFunc:THREE.NotEqualStencilFunc}));
  turf.receiveShadow=true;turf.rotation.x=-Math.PI/2;world.add(turf);
}
// The same local X axis and footprint are used by obstacles() and the map.
let carts=[];
function minecart(o,turn,cave,cube,rock){
  const group=new THREE.Group(), body=batch(), wheels=[];
  const wheel=new THREE.CylinderGeometry(1,1,1,14);
  group.rotation.y=turn;
  world.add(group);
  const place=(u,v)=>[o.x+u*o.rx+v*o.fx,o.z+u*o.rz+v*o.fz];
  function track(u,v,y,w,t,d,c){
    const [x,z]=place(u,v);
    cave.solid(cube,x,y,z,0,turn,0,w,t,d,c);
  }
  for(let j=-5;j<=5;j++)track(j*.28,0,.006,.14,.012,.73,0x604238);
  for(const s of [-1,1]){
    track(0,s*.232,.018,3.14,.018,.062,0x394259);
    track(0,s*.232,.029,3.14,.006,.031,0xe9c5a4);
    track(s*1.49,0,.091,.085,.16,.68,0x563c35);
    for(let j=-1;j<=1;j++)track(s*1.49,j*.21,.178,.086,.018,.107,0xffbe50);
  }
  const bar=(x,y,z,w,t,d,c,rz=0)=>body.solid(cube,x,y,z,0,0,rz,w,t,d,c);
  bar(0,.236,0,.81,.088,.42,0x202537);
  for(let j=0;j<3;j++)bar(0,.304+j*.092,0,.81+j*.049,.088,.488,[0x9b4624,0xc6662d,0xe28b40][j]);
  bar(0,.565,0,.98,.067,.58,0x465269);
  bar(0,.596,0,.987,.018,.59,0xa7b0ae);
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      bar(.34*s,.39,t*.256,.073,.32,.048,0x394052,-s*.22);
      for(const j of [-1,1])bar((.34+.023*j)*s,.39+.11*j,.282*t,.034,.034,.014,0xffda90);
      const w=batch(), hub=new THREE.Group();
      hub.position.set(.285*s,.15,t*.232);
      w.solid(wheel,0,0,0,Math.PI/2,0,0,.12,.08,.12,0x1e2433);
      w.solid(wheel,0,0,t*.043,Math.PI/2,0,0,.085,.018,.085,0x85909c);
      w.solid(cube,0,0,t*.056,0,0,0,.124,.036,.012,0x323448);
      w.solid(wheel,0,0,t*.066,Math.PI/2,0,0,.03,.015,.03,0xffbd5d);
      w.mesh(hub);group.add(hub);wheels.push(hub);
    }
    bar(0,.392,s*.257,.165,.165,.055,0x26324b,Math.PI/4);
    bar(0,.392,s*.289,.106,.106,.017,0xffd564,Math.PI/4);
    bar(0,.392,s*.3,.064,.064,.01,0xfffee6,Math.PI/4);
  }
  for(let j=0;j<9;j++)body.solid(rock,(j%3-1)*.26,.59+(j===4?.11:.014),Math.floor(j/3-1)*.14,j,.3*j,.8,.18,.129,.125,j%4===0?0xf8b74d:0x38435a);
  wheel.dispose();
  body.mesh(group);
  const shadow=new THREE.MeshBasicMaterial({map:shadowTexture(),transparent:true,depthWrite:false});
  add(new THREE.PlaneGeometry(1.7,1.2).rotateX(-Math.PI/2),shadow,0,.035,0,group,false);
  carts.push({o,group,wheels});
}
function build(h) {
  disposeTree(world);world=new THREE.Group();
  focus=orbit=0;resetControls();
  scene.add(world);felt(h);
  const rand=rng(7071+H*71+COURSE*211), cave=batch(), trim=batch(), lights=[];
  const cube=new THREE.BoxGeometry(), rock=new THREE.DodecahedronGeometry(1,0),spike=new THREE.ConeGeometry(1,1,6);
  const box=(x,y,z,w,t,d,color,ry=0,rz=0,lit=true)=>cave.solid(cube,x,y,z,0,ry,rz,w,t,d,color,lit);
  function stone(x,y,z,w,t,d,color){
    cave.solid(rock,x,y,z,rand()*.6,rand()*5,rand()*.55,w,t,d,color);
  }
  // Layered cyan / violet quartz. Each facet has a brighter, translucent-
  // looking tip and a darker base, all drawn in the same batch.
  function cluster(x,y,z,size,violet=false){
    if(COURSE===1){
      for(let j=-1;j<=1;j++){
        const u=x+j*size*.15;
        stone(u,y+.08*size,z,.25*size,(j?.19:.31)*size,.24*size,0x403748);
        stone(u,y+(j?.22:.35)*size,z+.11*size,.119*size,.103*size,.13*size,j?0xffb43c:0xffdd69);
      }
      if(size>1.2){
        box(x,y+.49*size,z,.18,size,.18,0x7c4634);
        box(x,y+size,z,.65,.1,.18,0x9e5c39);
        lantern(x,y+size-.265,z+.18);
      }
      lights.push([x,y+.25*size,z+.24,0xff7824]);return;
    }
    if(COURSE===2){
      const pillar=(u,w,t,c,angle=0)=>box(x,y+u*size,z,w*size,t*size,w*size,c,angle);
      pillar(.33,.39,1.12,0x467070);
      for(const u of [.11,.7,.89]){pillar(u,.48,.105,0xca8c45);pillar(u+.052,.5,.027,0xffdc85);}
      pillar(.99,.28,.14,0x295360);
      pillar(1.155,.17,.17,0x87fff4,Math.PI/4);
      for(const s of [-1,1])box(x,y+.438*size,z+s*size*.2,.13*size,.13*size,.023*size,0xffcd64,0,Math.PI/4);
      lights.push([x,y+1.19*size,z+.1,0x39ffdf]);return;
    }
    if(COURSE===3){
      for(let j=-1;j<=1;j++){
        const u=x+j*size*.19, ht=(j?.55:1)*size;
        box(u,y+.28*ht,z,.22*size,ht,.24*size,0x332332,.12);
        for(const v of [.49,.71]) box(u,y+v*ht,z,.226*size,.033*size,.25*size,0xff6114,.12,0,false);
        cave.solid(spike,u,y+.92*ht,z,0,.7,0,.14*size,.38*ht,.14*size,0x4d3041);
      }
      lights.push([x,y+.57*size,z+.23,0xff4310]);return;
    }
    const shades=violet?[0x8450ff,0xffb2ff,0xa479ff,0x633eec,0xc497ff]:[0x17c6dd,0xbaffff,0x56f8ff,0x138ec3,0x4fc5ff];
    for(let k=-1;k<=1;k++){
      const r=size*(k?.105:.162),height=size*(k?.5+rand()*.3:1);
      const bx=x+k*size*.16,bz=z+size*(k?.12:0);
      const point=(i,v,s)=>{
        const a=i*Math.PI*.4+1.2;
        return [bx+Math.cos(a)*r*s+v*k*height*.34,y+v*height,bz+Math.sin(a)*r*s+v*.08];
      };
      for(let i=0;i<5;i++){
        const A=point(i,0,.76),B=point(i+1,0,.76),C=point(i+1,.73,1),D=point(i,.73,1);
        const col=new THREE.Color(shades[i]), dark=col.clone().multiplyScalar(.31);
        cave.tri(A,B,C,dark,dark,col);cave.tri(A,C,D,dark,col,col);
        cave.tri(D,C,point(0,1,0),col,col,new THREE.Color(0xf4ffff));
      }
    }
    lights.push([x,y+size*.55,z+.05,violet?0x892aff:0x00aaff]);
  }
  function lantern(x,y,z){
    for(const offset of [-.18,.18])box(x,y+offset,z,.29,.075,.29,0x503455);
    box(x,y,z,.21,.32,.21,0xffef95,0,0,false);
    box(x,y-.072,z,.235,.037,.235,0xffb642,0,0,false);
    box(x,y+.26,z,.035,.17,.035,0xc88b48);
    lights.push([x,y,z+.09,0xff9028]);
  }
  const cx=(h.xmin+h.xmax)/2, cz=(h.zmin+h.zmax)/2, W=h.xmax-h.xmin+14, D=h.zmax-h.zmin+16;
  // distance from a spot to the middle of the lane, so props never block it
  const gap=(x,z)=>h.fork&&x*h.fork.side>0&&x*h.fork.side<h.fork.width+1&&z<0&&z>-h.fork.length?0:Math.min(...h.way.map(q=>Math.hypot(q.x-x,q.z-z)),Math.hypot(h.line.at(-1)[0]-x,h.line.at(-1)[1]-z));
  // u is metres right of the path, f is metres forward
  const at=(q,u,f=0)=>[q.x+u*Math.cos(q.a)+f*Math.sin(q.a), q.z+u*Math.sin(q.a)-f*Math.cos(q.a)];
  // Dark mineral pool below the raised lane, rock walls and vaulted ceiling.
  box(cx,-.79,cz,W+12,.16,D+12,0x103956);
  box(cx,8,cz,W+12,1,D+12,0x161634);
  const T=THEMES[COURSE], stones=T.rock;
  scene.fog.near=9;scene.fog.far=32;
  scene.background.set(T.sky);scene.fog.color.set(T.sky);
  bars=[];carts=[];
  // Rim light catches the moving ball. Scenery and turf use baked lighting.
  const rim=new THREE.DirectionalLight([0x79dfff,0xffbc72,0x7dffec,0xff7043][COURSE],.49);
  rim.position.set(-4,2,-8);world.add(rim);
  if(h.fork){
    const {side,width,length}=h.fork;
    for(let j=0;j<9;j++){
      const x=side*(width+.64),z=-length*(.3+j*.05);
      stone(x,-.22,z,.83,.79,.88,stones[j%6]);
      if(j%3===1)cluster(x,.1,z,1.28+j*.08,j%2);
    }
    for(const s of [-1,1]){
      const x0=s===side?side*1.51:-side*1.43;
      for(const k of [.385,.61]){
        const z=-k*length;
        box(x0,.05,z,.16,1.34,.16,0x533c3c);
        lantern(x0,.86,z);
      }
    }
  }
  featureArt(h,cave,cube,lights);
  for(const o of h.obs){
    const turn=-Math.atan2(o.rz,o.rx), look=(c,a=1)=>new THREE.MeshBasicMaterial({color:c,transparent:a<1,opacity:a,depthWrite:a===1});
    const pad=(w,d,c,a,y=.012)=>{const m=add(new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2),look(c,a),o.x,y,o.z);m.rotation.y=turn;};
    if(o.k==="m")minecart(o,turn,cave,cube,rock);
    else if(o.k==="b"){
      const gate=batch(),m=new THREE.Group();
      const panel=(x,y,w,t,d,col,rz=0)=>gate.solid(cube,x,y,0,0,0,rz,w,t,d,col);
      panel(0,.15,.89,.28,.22,COURSE===2?0x14504e:0x592635);
      for(const s of [-1,1]){
        panel(s*.386,.15,.086,.29,.24,0xffaa37);
        panel(0,.15+s*.118,.83,.047,.232,0xffd882);
        panel(s*.24,.15,.06,.148,.239,0xff9d39,s*.4);
      }
      panel(0,.15,.175,.175,.25,0xffa52f,Math.PI/4);
      panel(0,.15,.096,.096,.26,0xfff7b8,Math.PI/4);
      gate.mesh(m);
      world.add(m);m.rotation.y=turn;bars.push([o,m]);
    }
    else if(o.k==="h"){
      const tex=paint("sink"+COURSE,128,(g,s)=>{
        const colors=COURSE===3?["#631831","#df4019","#ff9622","#ffef75"]:["#0b284b","#136ba8","#51caf6","#acfcff"];
        const grad=g.createRadialGradient(64,64,0,64,64,64);
        colors.forEach((c,i)=>grad.addColorStop([0,.55,.91,1][i],c));
        g.fillStyle=grad;g.fillRect(0,0,s,s);
        g.strokeStyle=colors[3];g.lineWidth=2;
        for(let j=1;j<6;j++){g.beginPath();g.arc(64,64,9*j,j*2,j*2+1.45);g.stroke();}
      });
      add(new THREE.CircleGeometry(.55,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:tex}),o.x,.014,o.z);
      lights.push([o.x,.12,o.z,T.danger]);
      if(h.fork&&COURSE===3){
        // Alert beacons stand on the cushion, outside the ball's path.
        const x=Math.sign(o.x)*(h.fork.gap+.1);
        box(x,.46,o.z,.115,.43,.115,0x442336);
        box(x,.68,o.z,.18,.16,.18,0xff5118,0,0,false);
        box(x,.79,o.z,.105,.105,.105,0xffde67,0,Math.PI/4,false);
        lights.push([x,.74,o.z+.11,0xff4512]);
      }
    }
    else if(o.k==="f") pad(HW*2,1.1,0xffffff,.28);

  }
  const wall=(x,z)=>{for(let k=0;k<4;k++)stone(x,k*2.05,z,1.65+rand()*.7,2+rand()*.7,1.7+rand()*.65,stones[Math.floor(rand()*6)]);};
  for(let x=cx-W/2;x<=cx+W/2;x+=1.6){wall(x,cz-D/2);wall(x,cz+D/2);}
  for(let z=cz-D/2;z<=cz+D/2;z+=1.8){wall(cx-W/2,z);wall(cx+W/2,z);}
  for(let i=0;i<150;i++)
    cave.solid(spike,cx+(rand()-.5)*W,6.3+rand(),cz+(rand()-.5)*D,Math.PI,rand(),rand()*.15,.34+rand(),1+rand()*4,.38+rand(),stones[i%5]);
  let n=0;
  for(let i=0;i<h.way.length;i++)for(const side of [-1,1]){
    const q=h.way[i], [x,z]=at(q,side*(HW+.65+rand()*1.1));
    if(gap(x,z)<HW+.55)continue;
    const k=.35+rand()*.56, j=n++;
    stone(x,-.38,z,k,k*1.1,k,stones[j%6]);
    if(j%5===0)stone(x,.01,z,k*.81,k*.52,k*.88,[0x22767c,0x77513b,0x377076,0x4f2e43][COURSE]);
    if(j%9===0)cluster(x,.08,z,1.02+rand()*1.3,j%18===0);
    if(COURSE===0&&j%11===5)for(let m=0;m<3;m++){
      const t=.22+rand()*.35,xx=x+(rand()-.5)*.34,zz=z+m*.17;
      box(xx,t*.5,zz,.055,t,.055,0xffdeb3);stone(xx,t,zz,t*.4,t*.22,t*.39,0xff6170);
    }
  }
  // Heavy mine supports with warm lanterns, turned to follow the lane.
  const X=HW+1.6, timber=[0x99543c,0x905136,0x437175,0x564051][COURSE],
    cap=[0x38405c,0x39435c,0xffbf5d,0xe54a21][COURSE];
  for(let i=8;i<h.way.length-4;i+=12){
    const q=h.way[i];
    if([-1,1].some(s=>gap(...at(q,s*X))<X-.25))continue;
    const b=(u,y,w,t,d,color,rz=0,f=0,lit=true)=>{const [x,z]=at(q,u,f);box(x,y,z,w,t,d,color,-q.a,rz,lit);};
    for(const side of [-1,1]){
      b(side*X,1.98,.44,5.3,.58,timber);
      for(const y of [.48,.69,3.55,4.05])b(side*X,y,.51,.12,.65,cap);
      b(side*(X-.78),3.78,.29,2.08,.38,timber,side*-.85);
      const [x,z]=at(q,side*(X-.62));lantern(x,2.48,z);
    }
    b(0,4.53,2*X+.86,.46,.62,timber);
    for(let j=1;j<10;j+=2)b((j/10-.5)*X*1.8,4.2-.4*Math.sin(j*Math.PI/10),.09,.14,.09,0xffcc67,0,0,false);
  }
  for(const q of h.islands){
    const x=(q[0][0]+q[2][0])/2, z=(q[0][1]+q[2][1])/2;
    if(!h.obs.some(o=>o.k==="ramp")){stone(x,.02,z,.2,.3,.3,0x534775);cluster(x,.1,z,.7,true);}
  }
  const ripples=(key,rx,ry,base,line)=>paint(key,256,(ctx,s)=>{
    ctx.fillStyle=base;ctx.fillRect(0,0,s,s);ctx.strokeStyle=line;ctx.lineWidth=2;
    const r=rng(42);
    for(let i=0;i<70;i++){const x=r()*s,y=r()*s,l=10+r()*34;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+l/2,y-5,x+l,y);ctx.stroke();}
  },rx,ry);
  water=ripples("lake"+COURSE,(W+12)/5,(D+12)/5,T.pool,T.foam);
  add(new THREE.PlaneGeometry(W+12,D+12).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:water}),cx,-.66,cz);
  falls=ripples("falls"+COURSE,1,3,COURSE===3?"#d8480c":"#2b93bd","#e8ffffaa");falls.rotation=Math.PI/2;
  for(const side of COURSE===1?[]:[-1,1])
    add(new THREE.PlaneGeometry(1.7,8),new THREE.MeshBasicMaterial({map:falls,transparent:true,opacity:.8}),cx+side*W*.27,3.2,cz-D/2+2);
  // A tunnel behind the flag provides a clear dark silhouette.
  const end={x:h.cup.x,z:h.cup.z,a:h.way.at(-1).a};
  landmark(end,at,cave,cube,lights);
  const arch=(u,y,f,w,t,d,color,rz=0)=>{const [x,z]=at(end,u,f);box(x,y,z,w,t,d,color,-end.a,rz);};
  arch(0,1.54,2.35,4.4,4.25,.35,0x0e102d);
  for(let i=0;i<9;i++){const a=i*Math.PI/8;arch(2*Math.cos(a),1.22+2*Math.sin(a),1.95,.78,.51,.68,i%2?0x615678:0x76648a,a-Math.PI/2);}
  for(const sign of [-1,1]){
    arch(2*sign,.4,1.95,.55,1.65,.66,0x514768);
    let [x,z]=at(end,1.52*sign,.85);cluster(x,-.34,z,1.53,sign===1);
    [x,z]=at(end,1.89*sign,1.4);lantern(x,1.63,z);
  }
  // Gold-trimmed wooden cushions, built as continuous mitred strips so
  // neighbouring segments never overlap (overlaps shimmer while moving).
  const R=h.rails;
  const near=(i,d)=>{const loop=R.filter(r=>r.loop===R[i].loop), k=loop.indexOf(R[i]);return R.indexOf(loop[(k+d+loop.length)%loop.length]);};
  const miter=R.map((r,i)=>{
    const q=R[near(i,-1)];
    let x=-(r.nx+q.nx), z=-(r.nz+q.nz);
    const m=Math.hypot(x,z)||1; x/=m; z/=m;
    const k=1/Math.max(.5,-(x*r.nx+z*r.nz));
    return [x*k,z*k];
  });
  // inner/outer are metres outward from the physics edge
  function strip(y0,y1,inner,outer,color,lit=true){
    const base=new THREE.Color(color);
    R.forEach((r,i)=>{
      const j=near(i,1), n=Math.max(1,Math.ceil(r.len/.4));
      const at=(s,o,y)=>{
        const x=r.x+(r.bx-r.x)*s, z=r.z+(r.bz-r.z)*s;
        return [x+(miter[i][0]*(1-s)+miter[j][0]*s)*o, y+H0(x,z), z+(miter[i][1]*(1-s)+miter[j][1]*s)*o];
      };
      const tint=r.backstop&&y0===.046?new THREE.Color(0x2a4054):base;
      const tone=v=>tint.clone().multiplyScalar(lit?v:1);
      const quad=(a,b,c,d,col)=>{trim.tri(a,b,c,col);trim.tri(a,c,d,col);};
      for(let k=0;k<n;k++){
        const s=k/n, e=(k+1)/n;
        quad(at(s,inner,y0),at(e,inner,y0),at(e,inner,y1),at(s,inner,y1),tone(.9+.1*r.nx));
        quad(at(s,outer,y0),at(e,outer,y0),at(e,outer,y1),at(s,outer,y1),tone(.75));
        quad(at(s,inner,y1),at(e,inner,y1),at(e,outer,y1),at(s,outer,y1),tone(1.09));
      }
    });
  }
  strip(-.775,.046,0,.23,0x753e34);
  strip(.046,.236,0,.22,[0xb55e34,0x93482d,0x2a6464,0x513149][COURSE]);
  strip(.236,.31,0,.26,[0xf7a94e,0xee9841,0xeab263,0xff793a][COURSE]);
  strip(.198,.22,-.006,0,0xffdb7d,false);
  strip(.31,.316,.168,.193,0x9c583d);
  strip(.083,.105,-.006,0,[0x65f4f5,0xffad44,0x4dffe0,0xff5c22][COURSE],false);
  // evenly spaced posts along the whole rail
  let walked=0;
  for(const r of R){
    for(let s=(1.42-walked%1.42)%1.42;s<r.len;s+=1.42){
      const post=(y,pad,len,t,d,color)=>trim.solid(cube,r.x+r.tx*s-r.nx*pad,y+H0(r.x+r.tx*s,r.z+r.tz*s),r.z+r.tz*s-r.nz*pad,0,-Math.atan2(r.tz,r.tx),0,len,t,d,color);
      post(.155,.125,.092,.33,.28,0x453148);
      post(.327,.125,.055,.012,.21,0xd89550);
    }
    walked+=r.len;
  }
  cave.mesh();
  trim.mesh();
  for(const geom of [cube,rock,spike])geom.dispose();
  // A small retro mine placard floating beneath the crossbeam.
  const sign=paint("cave"+h.name,512,(ctx,s)=>{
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
  halos=motes(lights,2.74,glow,.76);
  sparks=motes(Array.from({length:94},()=>[(rand()-.5)*8,rand()*4+.26,3-rand()*17,COURSE===3?0xff7e2c:COURSE===1?0xffda83:rand()>.5?0xffdb7c:0x66dfff]),.072,glow,.88);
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
  if(!SET.calm)for(const item of spinning)item.group.rotation[item.axis]=clock*item.speed;
  for(const {o,group,wheels} of carts){
    const [x,z]=barAt(o);group.position.set(x,0,z);
    const roll=-obstacleMotion(o,obsNow).offset/.12;
    for(const wheel of wheels) wheel.rotation.z=roll;
  }
  for(const [o,m] of bars){const [x,z]=barAt(o);m.position.x=x;m.position.z=z;}
  if(!SET.calm){water.offset.set(clock*.015,clock*.03);falls.offset.x=clock*.6;}
  sparks.position.y=SET.calm?0:Math.sin(clock*.67)*.24;
  sparks.position.x=SET.calm?0:Math.sin(clock*.36)*.45;
  halos.material.opacity=SET.calm?.78:.78+.06*Math.sin(clock*2.3);
}

/* ---- ball that really rolls ---- */
const baseBall = ball;
ball = function (col, sk) {
  const g = baseBall(col, sk), b = g.children[0];
  b.geometry.dispose();
  b.geometry = new THREE.SphereGeometry(BALL, 32, 24);
  b.castShadow = true;
  golfFinish(b); if(col)b.material.color.set(col);
  g.userData.spin = new THREE.Quaternion();
  g.userData.last = null;
  return g;
};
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
  sh.visible=!q.out && air>-.007 && air<4;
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
  if(d>.00001 && d<2.2 && axis.lengthSq()>1e-10 && air<.03){
    u.rollAxis=axis.normalize();u.spin.premultiply(new THREE.Quaternion().setFromAxisAngle(u.rollAxis,d/BALL));
  }else if(air>=.03&&d<1&&u.rollAxis)u.spin.premultiply(new THREE.Quaternion().setFromAxisAngle(u.rollAxis,d*.8/BALL));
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
  for (let i = 0; i < n; i++) {
    const m = add(new THREE.IcosahedronGeometry(0.06), new THREE.MeshBasicMaterial({ color: colors[i % colors.length] }), x, 0.2, z, scene, false);
    bits.push({ m, v: V(Math.random() * 3 - 1.5, up * (0.4 + Math.random()), Math.random() * 3 - 1.5), life: 1.4 });
  }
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
    if(!q.done) cheered.delete(q);
    if (q.outcome==="holed" && !cheered.has(q)) { cheered.add(q); if (Math.hypot(q.x - hole.cup.x, q.z - hole.cup.z) < 0.5) burst(q.x, q.z, [0xff5a5f, 0xffd23f, 0x3bceac, 0x7b8cff], mobileGPU?28:70, 5); }
  });
  bits = bits.filter((b) => {
    b.life -= dt;
    b.v.y -= 9 * dt;
    b.m.position.addScaledVector(b.v, dt);
    if (b.life > 0) return true;
    disposeTree(b.m);
    return false;
  });
};
