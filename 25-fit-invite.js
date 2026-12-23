// 25-fit-invite.js - Full-screen phone sizing, quick play and one-tap invites
/* ---- sizing ---- */
function fit() {
  if (!renderer) return;
  const c = $("c"), w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight;
  const phone = matchMedia("(pointer: coarse)").matches;
  const ceiling=SET.quality==="low"?1:SET.quality==="medium"?1.35:(phone||mobileGPU?1.5:2);
  const ratio=(SET.sharp?Math.min(devicePixelRatio,ceiling):1)*SET.resolution;
  if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
  if(c.width!==Math.floor(w*ratio)||c.height!==Math.floor(h*ratio))renderer.setSize(w,h,false);
  camera.aspect = w / h;
  camera.zoom = Math.max(0.7, Math.min(1, w / h / 0.8)); // see more on tall screens
  camera.updateProjectionMatrix();
}
let fitFrame,lateFit;
function refit(){
  cancelAnimationFrame(fitFrame);clearTimeout(lateFit);
  fitFrame=requestAnimationFrame(fit);lateFit=setTimeout(fit,280);
} // iOS reports late
addEventListener("load", refit);
["resize", "orientationchange", "fullscreenchange"].forEach((n) => addEventListener(n, refit));
window.visualViewport && visualViewport.addEventListener("resize", refit);
window.ResizeObserver && new ResizeObserver(refit).observe($("c"));
["gesturestart", "dblclick"].forEach((n) => document.addEventListener(n, (e) => e.preventDefault()));

/* ---- invites ---- */
const inviteCode = () => location.hash.match(/^#r-([a-z0-9]{5})$/i)?.[1].toUpperCase();
function joinInvite() {
  const code = inviteCode();
  if (!code || state !== "menu" || net.sess) return;
  takeName();
  history.replaceState(null, "", location.pathname + location.search);
  home();
  $("jc").value = code;
  connect({ t: "join", code, name: setupList[0].name });
}
addEventListener("hashchange", joinInvite);
async function sendInvite(code, share) {
  const url = location.origin + location.pathname + "#r-" + code;
  try {
    if (share && navigator.share) return await navigator.share({ title: "Underground Putt", url });
    await navigator.clipboard.writeText(url);
    toast("Invite link copied");
  } catch (e) {
    if (e.name !== "AbortError") prompt("Copy this invite link", url);
  }
}
