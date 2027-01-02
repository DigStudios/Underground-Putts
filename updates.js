// Each open page decides when to restart, even if another tab activates the build.
(() => {
  if (!/^https?:$/.test(location.protocol)) return;
  const current = document.querySelector('meta[name="putt-build"]').content;
  const notice = document.getElementById("updateNotice");
  const frame = notice.querySelector(".vFrame");
  const later = document.getElementById("updateLater");
  const reopen = document.getElementById("showUpdate");
  const restart = document.getElementById("restartNow");
  const detail = document.getElementById("updateDetail");
  const sw = navigator.serviceWorker;
  let registration, offered, restarting = false, checking = false;
  let timer;

  function show(build) {
    if (build === current) { offered = null; notice.hidden = true; return; }
    if (!build || build === offered) return;
    offered = build;
    detail.textContent = document.getElementById("hud").hidden
      ? "Restart to play the new version." : "Finish your hole first to keep your score.";
    notice.hidden = frame.hidden = false;
    reopen.hidden = true;
  }
  later.onclick = () => {
    frame.hidden = true;
    reopen.hidden = false;
  };
  reopen.onclick = () => {
    frame.hidden = false;
    reopen.hidden = true;
    later.focus({preventScroll:true});
  };
  notice.addEventListener("keydown", e => {
    if (e.key === "Escape" && !restarting) later.click();
    e.stopPropagation();
  });

  function retry() {
    clearTimeout(timer);
    restarting = restart.disabled = later.disabled = false;
    detail.textContent = "Couldn’t update. Try again.";
    restart.textContent = "Restart now";
  }
  restart.onclick = () => {
    if (restarting) return;
    restarting = restart.disabled = later.disabled = true;
    restart.textContent = "Restarting…";
    timer = setTimeout(retry,15000);
    location.reload();
  };

  // Check the small release ID independently of worker installation.
  async function check() {
    if (checking || restarting || document.hidden || navigator.onLine === false) return;
    checking = true;
    try {
      const r = await fetch("./version.json",{cache:"no-store",signal:AbortSignal.timeout(5000)});
      if (!r.ok) return;
      const build = (await r.json()).build;
      if (!/^[a-f0-9]{20}$/.test(build) || restarting) return;
      show(build);
      if (build !== current && registration && !registration.installing)
        registration.update().catch(()=>{});
    } catch { /* Keep playing through disconnects and deploys. */ }
    finally { checking = false; }
  }
  if (sw) {
    sw.addEventListener("controllerchange",check);
    sw.register("./sw.js",{updateViaCache:"none"}).then(reg => { registration=reg; }).catch(()=>{});
  }
  check();
  setInterval(check,10000);
  document.addEventListener("visibilitychange",check);
  addEventListener("online",check);
  addEventListener("pageshow",e => { if (e.persisted) check(); });
})();
