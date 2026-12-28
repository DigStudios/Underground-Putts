// 25-fit-invite.js - Full-screen phone sizing, quick play and one-tap invites
/* ---- sizing ---- */
function fit() {
  if (!renderer) return;
  const c = $("c"), w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight;
  const phone = matchMedia("(pointer: coarse)").matches;
  renderer.setPixelRatio(SET.sharp ? Math.min(devicePixelRatio, phone || mobileGPU ? 1.5 : 2) : 1);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.zoom = Math.max(0.7, Math.min(1, w / h / 0.8)); // see more on tall screens
  camera.updateProjectionMatrix();
}
const refit = () => [0, 150, 500].forEach((t) => setTimeout(fit, t)); // iOS reports late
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
  const base=location.protocol==="file:"?"http://localhost:8080/":location.origin+location.pathname;
  if(location.protocol==="file:"||["localhost","127.0.0.1"].includes(location.hostname)){
    return prompt("Room "+code+" · Friends can join at your computer’s LAN address on port "+(location.port||8080)+". Enter this code there.",code);
  }
  const url = base + "#r-" + code;
  try {
    if (share && navigator.share) return await navigator.share({ title: "Underground Putt", url });
    await navigator.clipboard.writeText(url);
    toast("Invite link copied");
  } catch (e) {
    if (e.name !== "AbortError") prompt("Copy this invite link", url);
  }
}
