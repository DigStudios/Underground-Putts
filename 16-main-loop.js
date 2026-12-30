// 16-main-loop.js - Starts 3D, camera, draws every frame
function init() {
  renderer = new THREE.WebGLRenderer({ canvas: $("c"), antialias: !mobileGPU, stencil:true });
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x19162f);
  scene.fog = new THREE.Fog(0x19162f, 7, 28);
  camera = new THREE.PerspectiveCamera(65, 1, 0.05, 300);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x364c51, 0.82));
  const d = new THREE.DirectionalLight(0xfff6eb, 0.63);
  d.position.set(30, 50, 20);
  scene.add(d);scene.add(d.target);
  d.shadow.mapSize.set(1024,1024);
  Object.assign(d.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:1,far:80});
  d.shadow.bias=-.00045;d.shadow.normalBias=.012;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.userData10=d;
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
    if(document.hidden)return;
    mixAudio();
    v10Frame(dt);
    if(!net.on && !$("panel").hidden && state!=="menu") return;
    if(playback)filmTick(dt);
    else if(state==="menu")menuScene(dt);
    else tick(dt);
    if(!$("panel").hidden&&$("planner"))drawPlan();
  })(last);
}
function tick(dt) {
  const p = P[turn];
  if (!p || state == "menu") return;
  if(!net.on && state!=="roll") obsNow+=dt;
  if (state == "aim" || state == "roll") {
    p.th += dt;
  }
  if (state == "aim") {
    if (keys.ArrowLeft || keys.a) aim -= 1.3 * dt * SET.sense * (SET.precision?.2:1);
    if (keys.ArrowRight || keys.d) aim += 1.3 * dt * SET.sense * (SET.precision?.2:1);
    if(charging) updateCharge();
  }
  if(state==="roll" && !net.on) {
    for(simLeft+=dt;simLeft+1e-10>=STEP && state==="roll";simLeft-=STEP) {
      obsNow+=STEP;
      if(P.length===1 && Math.round(p.time/STEP)%36===35)captureFrame(p);
      physics(STEP);
    }
  } else simLeft=0;
  P.forEach(q=>{
    updateBall(q,q===p);
    q.g.visible=q===p || (!q.done && Math.hypot(q.x-p.x,q.z-p.z)>.21);
  });
  const wd = $("wd");
  if (wd && hole.ws) wd.style.transform = `rotate(${hole.wa - camHead}rad)`;
  const d=$("distance");
  if(d) {
    const txt=dist(p).toFixed(dist(p)<10?1:0)+" m";
    if(d.textContent!==txt) d.textContent=txt;
  }
  updateGhost(p);
  followBall(p,dt);
  aimDots(p);
  showPower(p);
  animateCavern();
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
  $("un").value = ls("bg_name", "");
  showSetup();
});
