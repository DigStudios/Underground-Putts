const mobileGPU=matchMedia("(pointer:coarse)").matches || innerWidth<700;
let simLeft=0;
// 16-main-loop.js - Starts 3D, camera, draws every frame
function init() {
  renderer = new THREE.WebGLRenderer({ canvas: $("c"), antialias: !mobileGPU, stencil:true });
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fd3ff);
  scene.fog = new THREE.Fog(0x9fd3ff, 40, 140);
  camera = new THREE.PerspectiveCamera(65, 1, 0.05, 300);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x364c51, 0.82));
  const d = new THREE.DirectionalLight(0xfff6eb, 0.63);
  d.position.set(30, 50, 20);
  scene.add(d);
  arrow=makeAim();
  const rs = () => {
    renderer.setPixelRatio(SET.sharp?Math.min(devicePixelRatio,mobileGPU?1.5:2):1);
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  addEventListener("resize", rs);
  rs();
  let last = performance.now();
  (function loop(n) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, (n - last) / 1000);
    last = n;
    tick(dt);
  })(last);
}
function tick(dt) {
  const p = P[turn];
  if (!p || state == "menu") return;
  if (state == "aim" || state == "roll") {
    p.th += dt;
    const e = MODE == "speed" && $("tm");
    if (e) e.textContent = `Time ${Math.floor(p.th)}s (+${Math.floor(p.th / 10)})`;
  }
  if (state == "aim") {
    if (keys.ArrowLeft || keys.a) aim -= 1.3 * dt;
    if (keys.ArrowRight || keys.d) aim += 1.3 * dt;
    if(charging) updateCharge();
  }
  if(state==="roll" && !net.on) {
    for(simLeft+=dt;simLeft+1e-10>=STEP && state==="roll";simLeft-=STEP) physics(STEP);
  } else simLeft=0;
  P.forEach(q=>{
    updateBall(q,q===p);
    q.g.visible=q===p || (!q.done && Math.hypot(q.x-p.x,q.z-p.z)>.21);
  });
  if (online && R) {
    const now = performance.now();
    if (now - lastP > 180) {
      lastP = now;
      pres({ h: H, s: p.st, x: +p.x.toFixed(2), z: +p.z.toFixed(2), t: p.sc, d: p.done });
      board();
    }
    const seen = {};
    R.peers().forEach((q) => {
      const e = q.presence;
      if (q.isMe || !e || e.h !== H) return;
      seen[q.peer] = 1;
      let g = ghosts[q.peer];
      if (!g) {
        g = ghosts[q.peer] = ball(COL[ci(e.n)], e.k);
        scene.add(g);
      }
      g.visible = true;
      const k = Math.min(1, dt * 8);
      g.position.x += ((+e.x || 0) - g.position.x) * k;
      g.position.z += ((+e.z || 0) - g.position.z) * k;
      g.position.y = BALL+groundAt(g.position.x,g.position.z).floor;
    });
    Object.keys(ghosts).forEach((k) => {
      if (!seen[k]) ghosts[k].visible = false;
    });
  }
  trail(p, state == "roll");
  const wd = $("wd");
  if (wd && hole.ws) wd.style.transform = `rotate(${hole.wa - camHead}rad)`;
  const d=$("distance");
  if(d) {
    const txt=dist(p).toFixed(dist(p)<10?1:0)+" m";
    if(d.textContent!==txt) d.textContent=txt;
  }
  followBall(p,dt);
  aimDots(p);
  showPower(p);
  if(grid) {
    grid.visible=state==="aim" && dist(p)<5.8;
    beads.visible=grid.visible && !SET.calm;
    if(beads.visible) {
      const a=beads.geometry.attributes.position;
      beads.userData.list.forEach((b,i)=>{
        const [dx,dz]=grad(b.x,b.z), f=((clock*.5+b.t)%1-.5)*3;
        const x=b.x-f*dx,z=b.z-f*dz;
        a.setXYZ(i,x,H0(x,z)+.022,z);
      });
      a.needsUpdate=true;
    }
    TIME.value=SET.calm?0:clock;
    for(const ring of rings){
      const t=((TIME.value+ring.userData.phase)%6)/6;
      ring.scale.setScalar(.03+ring.userData.max*t);
      ring.material.opacity=(1-t)*.47;
    }
  }
  renderer.render(scene, camera);
}
window.addEventListener("load", () => {
  if (!window.THREE) {
    document.body.insertAdjacentHTML(
      "beforeend",
      '<p style="position:fixed;top:40%;width:100%;text-align:center">Could not load the 3D engine. Check your connection.</p>',
    );
    return;
  }
  init();
  const k = ls("bg_me", null),
    U = ls("bg_users", {});
  if (k && U[k]) {
    $("un").value = U[k].name;
  }
});
