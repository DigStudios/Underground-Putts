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
  scene.add(d);
  arrow=makeAim();
  fit();
  let last = performance.now();
  (function loop(n) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, (n - last) / 1000);
    last = n;
    if(!net.on && !$("panel").hidden && state!=="menu"){updateSound();return;}
    tick(dt);
  })(last);
}
function tick(dt) {
  const p = P[turn];
  if(state==="menu")return menuFrame(dt);
  if(!p)return;
  if (state == "aim" || state == "roll") {
    p.th += dt;
  }
  if (state == "aim") {
    const rate=(keys.Shift?.24:charging?.54:1.3)*dt;
    if(keys.ArrowLeft||keys.a||keys.A)aim-=rate;
    if(keys.ArrowRight||keys.d||keys.D)aim+=rate;
    if(charging) updateCharge();
  }
  if(!net.on && state!=="roll")hole.elapsed+=dt;
  if(state==="roll" && !net.on) {
    for(simLeft+=dt;simLeft+1e-10>=STEP && state==="roll";simLeft-=STEP){physics(STEP);hole.elapsed+=STEP;}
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
  if(loading.dataset.failed)return;
  try{init();}catch(e){$("loadTip").textContent="WebGL unavailable. Enable hardware acceleration and reload.";console.error(e);return;}
  $("un").value = ls("bg_name", "");
  showSetup();
  menuFrame(0);$("loader").hidden=true;
});
