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
if (!document.fullscreenEnabled) full.hidden = true; // iPhone cannot do it

/* ---- play without a PIN ---- */
const quick = document.createElement("button");
quick.className = "go";
quick.textContent = "Play now";
// sits straight under the name box
$("un").after(quick);
$("bl").className = "";
quick.onclick = () => {
  const U = ls("bg_users", {});
  let n = $("un").value.trim() || "Golfer" + Math.floor(100 + Math.random() * 900);
  const base = n.slice(0, 10);
  for (let i = 2; U[n.toLowerCase()]?.h || n.toLowerCase() in Object.prototype; i++) n = base + i;
  const k = n.toLowerCase();
  U[k] = U[k] || { name: n, h: "", best: null, rounds: 0, aces: 0 };
  sv("bg_users", U);
  me = k;
  sv("bg_me", k);
  $("login").hidden = true;
  setupList = [{ name: U[k].name, acct: k }];
  showSetup();
  joinInvite();
};

/* ---- invites ---- */
const inviteCode = () => location.hash.match(/^#r-([a-z0-9]{5})$/i)?.[1].toUpperCase();
function joinInvite() {
  const code = inviteCode();
  if (!code || !me || state !== "menu" || net.sess) return;
  history.replaceState(null, "", location.pathname + location.search);
  home();
  $("jc").value = code;
  connect({ t: "join", code, name: setupList[0].name });
}
["bl", "bc"].forEach((id) => {
  const old = $(id).onclick;
  $(id).onclick = async (e) => {
    await old(e);
    joinInvite();
  };
});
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
