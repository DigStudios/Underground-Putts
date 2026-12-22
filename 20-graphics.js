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
function speckle(x, s, colors, n, w = 2, h = 5) {
  for (let i = 0; i < n; i++) {
    x.fillStyle = colors[i % colors.length];
    x.fillRect(Math.random() * s, Math.random() * s, w, h);
  }
}
const checker = (key, a, b) => (rx, ry) => paint(key, 256, (x, s) => {
  for (let i = 0; i < 4; i++) { x.fillStyle = i == 0 || i == 3 ? a : b; x.fillRect((i % 2) * 128, (i >> 1) * 128, 128, 128); }
  speckle(x, s, ["#ffffff18", "#00000018", "#d8ff5a20"], 2600);
}, rx, ry);
const fairTex = checker("fair", "#79cf2f", "#63b824"), roughTex = checker("rough", "#4c9c26", "#438d21");
const toon = (color, extra) => new THREE.MeshToonMaterial(Object.assign({ color }, extra));
function add(geo, m, x, y, z, parent = world, shadow = true) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = shadow;
  o.receiveShadow = true;
  parent.add(o);
  return o;
}
function ground(geo, map, x, y, z) {
  const o = add(geo, new THREE.MeshLambertMaterial({ map }), x, y, z, world, false);
  o.rotation.x = -Math.PI / 2;
  return o;
}
// many copies of one shape, drawn in a single call so it stays fast
function scatter(geo, color, n, place) {
  const m = new THREE.InstancedMesh(geo, toon(color), n), d = new THREE.Object3D();
  for (let i = 0; i < n; i++) { place(d, i); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }
  world.add(m);
}
let water = [], flag, sun, sky;
function setupScene() {
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  sun = scene.children.find((c) => c.isDirectionalLight);
  sun.shadow.mapSize.set(mobileGPU?512:1536,mobileGPU?512:1536);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, far: 120 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0005;
  scene.add(sun.target);
  const clouds = paint("sky", 1024, (x, s) => {
    const g = x.createLinearGradient(0, 0, 0, s / 2);
    g.addColorStop(0, "#1457c8aa"); g.addColorStop(1, "#ffffff00");
    x.fillStyle = g; x.fillRect(0, 0, s, s);
    x.fillStyle = "#ffffffcc";
    for (let i = 0; i < 16; i++) {
      const cx = Math.random() * s, cy = 260 + Math.random() * 170;
      for (let k = 0; k < 7; k++) { x.beginPath(); x.ellipse(cx + k * 17 - 50, cy - Math.random() * 14, 26, 14, 0, 0, 7); x.fill(); }
    }
  });
  sky = add(new THREE.SphereGeometry(200, 32, 16), new THREE.MeshBasicMaterial({ map: clouds, transparent: true, side: THREE.BackSide, fog: false, depthWrite: false }), 0, 0, 0, scene, false);
  sky.receiveShadow = false;
}
build = function (h) {
  if (!sun) setupScene();
  disposeTree(world);
  world = new THREE.Group();
  water = [];
  const L = h.len, W = h.hw, mid=(h.zmin+h.zmax)/2, D=h.zmax-h.zmin, r = rng(h.len * 31 + SEED);
  ground(new THREE.PlaneGeometry(300, 300), roughTex(60, 60), 0, -0.02, 0);
  courseMesh(h);
  h.hz.slice().reverse().forEach((z,index) => {
    const wet = z.t == "water";
    const map = paint(z.t, 128, (x, s) => {
      x.fillStyle = wet ? "#1fa6e8" : "#f2d589"; x.fillRect(0, 0, s, s);
      speckle(x, s, wet ? ["#8fe0ff", "#1488cc"] : ["#fff0bd", "#d9b562"], wet ? 90 : 900, wet ? 14 : 2, 2);
    }, 3, 3);
    ground(new THREE.CircleGeometry(z.R, 40), map, z.x, .003+index*.002, z.z);
    add(new THREE.TorusGeometry(z.R, .046, 6, 54), toon(wet ? 0x9aa3ad : 0xc99a52), z.x, -.024, z.z).rotation.x = Math.PI / 2;
    if (wet) water.push(map);
  });
  h.sl.forEach((z) => {
    const a = Math.atan2(z.ax, -z.az);
    for (const o of [-1, 0, 1]) {
      const c = add(new THREE.ConeGeometry(0.3, 0.8, 3).rotateX(-Math.PI / 2).scale(1, 0.1, 1), toon(0xfff36b), z.x + o * z.R * 0.35 * Math.cos(a), 0.07, z.z + o * z.R * 0.35 * Math.sin(a));
      c.rotation.y = -a;
    }
  });
  add(new THREE.CircleGeometry(0.34, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x111111 }), h.cup.x, 0.045, h.cup.z, world, false);
  add(new THREE.CylinderGeometry(0.035, 0.035, 2.4), toon(0xffffff), h.cup.x, 1.2, h.cup.z);
  flag = add(new THREE.PlaneGeometry(0.9, 0.55, 10, 1).translate(0.45, 0, 0), toon(0xff3b3b, { side: 2 }), h.cup.x, 2.1, h.cup.z);
  // wooden rails and posts
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(0.3, 0.4, D), toon(0x9c5a2b), s * (W + 0.1), 0.25, mid);
    add(new THREE.BoxGeometry(0.42, 0.1, D), toon(0xc98545), s * (W + 0.1), 0.5, mid);
    for (let z = h.zmax; z > h.zmin; z -= 4) add(new THREE.CylinderGeometry(0.24, 0.28, 0.75, 8), toon(0x7a431f), s * (W + 0.1), 0.37, z);
  }
  const side = (d, min, spread) => d.position.set((r() < 0.5 ? -1 : 1) * (W + min + r() * spread), 0, h.zmax + 4 - r() * (D + 16));
  scatter(new THREE.ConeGeometry(0.09, 0.8, 4).translate(0, 0.35, 0), 0x86d13a, mobileGPU?850:2200, (d) => { side(d, 0.5, 6); d.rotation.set(r() * 0.6 - 0.3, r() * 6, r() * 0.6 - 0.3); d.scale.setScalar(0.5 + r()); });
  [0xffffff, 0xffd23f, 0xff6fae].forEach((c) => scatter(new THREE.IcosahedronGeometry(0.09), c, 60, (d) => { side(d, 0.6, 5); d.position.y = 0.3 + r() * 0.2; }));
  woodland(W,D,mid,r);
  for(const z of [h.zmin-.14,h.zmax+.14]){
    add(new THREE.BoxGeometry(W*2,.46,.28),toon(0x9c5a2b),0,.22,z);
    add(new THREE.BoxGeometry(W*2,.09,.31),toon(0xe29c5b),0,.49,z);
  }
  for (let i=0; i<(mobileGPU?10:26);i++) {
    const o = add(new THREE.DodecahedronGeometry(1), toon([0x8d8f9a, 0xa39b94][i % 2]), 0, 0, 0);
    side(o, 2.2, 8);
    o.scale.set(0.5 + r() * 1.8, 0.4 + r() * 1.6, 0.5 + r() * 1.4);
    o.rotation.y = r() * 6;
    o.position.x += Math.sign(o.position.x) * o.scale.x;
  }
  const board = paint("sign" + H + "-" + h.par, 256, (x) => {
    x.fillStyle = "#b8763a"; x.fillRect(0, 0, 256, 256);
    x.fillStyle = "#00000022"; for (let y = 60; y < 256; y += 64) x.fillRect(0, y, 256, 5);
    x.fillStyle = "#fff"; x.textAlign = "center"; x.font = "900 130px sans-serif"; x.fillText(H + 1, 128, 140);
    x.font = "900 56px sans-serif"; x.fillText("PAR " + h.par, 128, 220);
  });
  add(new THREE.BoxGeometry(0.2, 1.4, 0.15), toon(0x7a431f), -W + 0.9, 0.7, -6.1);
  add(new THREE.BoxGeometry(1.5, 1.3, 0.12), new THREE.MeshLambertMaterial({ map: board }), -W + 0.9, 1.7, -6);
  scene.add(world);
};
/* ---- ball that really rolls ---- */
const baseBall = ball;
ball = function (col, sk) {
  const g = baseBall(col, sk), b = g.children[0];
  b.geometry.dispose();
  b.geometry = new THREE.SphereGeometry(BALL, 32, 24);
  b.castShadow = true;
  b.material.color.setHex(0xf7faff);
  const dimples = paint("dimples", 256, (x, s) => {
    x.fillStyle = "#fff"; x.fillRect(0, 0, s, s);
    x.fillStyle = "#00000024";
    for (let j = 0; j < 16; j++) for (let i = 0; i < 24; i++) { x.beginPath(); x.arc(i * 10.7 + (j % 2) * 5, j * 16 + 8, 3.6, 0, 7); x.fill(); }
  });
  if (!b.material.map) { b.material.map = dimples; b.material.needsUpdate = true; }
  g.userData.spin = new THREE.Quaternion();
  g.userData.last = null;
  return g;
};
// Draw one continuous course mesh with the same coordinates used by the
// server. Paint the cuts of grass in texture space, avoiding stacked planes.
function courseMesh(h) {
  const W=h.hw*2, D=h.zmax-h.zmin, mid=(h.zmin+h.zmax)/2;
  const c=document.createElement("canvas");
  c.width=mobileGPU?512:1024; c.height=Math.min(renderer.capabilities.maxTextureSize,mobileGPU?(D>52?2048:1024):(D>52?4096:2048));
  const ctx=c.getContext("2d");
  ctx.scale(c.width/W,c.height/D);
  ctx.translate(h.hw,-h.zmin);
  const check=(a,b,step)=>{
    for(let i=-Math.ceil(h.hw/step);i*step<h.hw;i++)
      for(let j=Math.floor(h.zmin/step);j*step<h.zmax;j++){
        ctx.fillStyle=(i+j)%2?a:b;
        ctx.fillRect(i*step,j*step,step+.03,step+.03);
      }
  };
  check("#448e36","#398437",2);
  ctx.save();
  ctx.beginPath();ctx.rect(3-h.hw,h.zmin,W-6,D);ctx.clip();
  check("#62b951","#55ad49",2);ctx.restore();
  ctx.save();
  ctx.beginPath();ctx.arc(h.cup.x,h.cup.z,6,0,2*Math.PI);ctx.clip();
  check("#79c858","#81ce61",1.5);ctx.restore();
  const rand=rng(423);
  for(let i=0;i<26000;i++){
    ctx.fillStyle=i%2?"#1638141b":"#ffffc228";
    ctx.fillRect(rand()*W-h.hw,rand()*D+h.zmin,.028,.046);
  }
  const tex=new THREE.CanvasTexture(c);
  tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const geo=new THREE.PlaneGeometry(W,D,Math.ceil(W*6),Math.ceil(D*6));
  const at=geo.attributes.position, col=[];
  for(let i=0;i<at.count;i++){
    const t=groundAt(at.getX(i),mid-at.getY(i));
    at.setZ(i,t.y);
    const k=Math.min(1,t.y);
    col.push(.94+.25*k,.96+.10*k,.94-.09*k);
  }
  geo.setAttribute("color",new THREE.Float32BufferAttribute(col,3));
  geo.computeVertexNormals();
  const o=ground(geo,tex,0,0,mid);
  o.material.vertexColors=true;
}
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
function woodland(W,D,mid,r) {
  const n=mobileGPU?40:65;
  const trees=Array.from({length:n},()=>({
    x:(r()<.5?-1:1)*(W+3.5+r()*14),z:mid+(r()-.5)*(D+15),k:.76+.94*r()
  }));
  function plant(d,i,y){
    const a=trees[i];
    d.position.set(a.x,y*a.k,a.z);
    d.scale.setScalar(a.k);
  }
  scatter(new THREE.CylinderGeometry(.2,.31,1.8,7),0x704224,n,(d,i)=>plant(d,i,.9));
  for(let j=0;j<3;j++) scatter(new THREE.ConeGeometry(1.65-.36*j,1.94,9),
    [0x12604a,0x187e51,0x29a45e][j],n,(d,i)=>plant(d,i,2.1+j));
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
  for(let i=1;i<=4;i++) g.children[i].visible=!(q.moving || (active && state==="roll"));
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
const quietToast = toast;
toast = function (t, ms) {
  if (t.startsWith("Splash") && P[turn]) burst(P[turn].x, P[turn].z, [0xffffff, 0x6fd0ff], mobileGPU?18:42, 4);
  quietToast(t, ms);
};
const cheered = new WeakSet(), plainTick = tick;
let clock = 0;
tick = function (dt) {
  clock += dt;
  plainTick(dt);
  if(state==="menu") return;
  if (!sun) return;
  renderer.shadowMap.enabled = sun.castShadow = SET.sharp && !mobileGPU;
  sky.position.copy(camera.position);
  water.forEach((t) => t.offset.set(clock * 0.06, Math.sin(clock) * 0.05));
  if (flag && !SET.calm) {
    const a = flag.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * 7 - clock * 7) * 0.12 * a.getX(i));
    a.needsUpdate = true;
  }
  const p = P[turn];
  if (p && p.g) {
    sun.target.position.set(p.x, 0, p.z - 8);
    sun.position.set(p.x + 14, 28, p.z + 4);
    if (state == "roll" && !p.y && Math.random() < 0.6 && hole.hz.some((z) => z.t == "sand" && Math.hypot(p.x - z.x, p.z - z.z) < z.R) && Math.hypot(vx, vz) > 1) burst(p.x, p.z, [0xf2d589, 0xd9b562], 3, 1.5);
  }
  P.forEach((q) => {
    if(!q.done) cheered.delete(q);
    if (q.done && !cheered.has(q)) { cheered.add(q); if (Math.hypot(q.x - hole.cup.x, q.z - hole.cup.z) < 0.5) burst(q.x, q.z, [0xff5a5f, 0xffd23f, 0x3bceac, 0x7b8cff], mobileGPU?28:70, 5); }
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
