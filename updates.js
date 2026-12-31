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
    if (!build || build === current || build === offered) return;
    offered = build;
    if (!document.getElementById("hud").hidden)
      detail.textContent = "Finish your hole first to keep your score.";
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
  function identify(worker) {
    if (worker && worker.state !== "redundant") worker.postMessage({type:"PUTT_VERSION"});
  }
  function inspect() {
    identify(registration?.waiting || sw.controller || registration?.active);
  }
  function watch(worker) {
    if (!worker) return;
    worker.addEventListener("statechange", () => {
      if (worker.state === "installed" || worker.state === "activated") identify(worker);
    });
  }
  async function getVersion() {
    const response = await fetch("./version.json", {cache:"no-store",signal:AbortSignal.timeout(10000)});
    if (!response.ok) throw Error("Update check failed");
    return (await response.json()).build;
  }
  restart.onclick = async () => {
    if (restarting) return;
    restarting = restart.disabled = later.disabled = true;
    restart.textContent = "Restarting…";
    timer = setTimeout(retry,15000);
    try {
      if (registration?.waiting) {
        registration.waiting.postMessage({type:"PUTT_ACTIVATE"});
      } else if (sw?.controller) {
        // Another tab may already have activated the update.
        identify(sw.controller);
      } else {
        if (await getVersion() !== offered) return retry();
        location.reload();
      }
    } catch { retry(); }
  };

  async function check() {
    if (checking || restarting || document.hidden || !navigator.onLine) return;
    checking = true;
    try {
      if (registration) {
        inspect();
        await registration.update();
      } else {
        show(await getVersion());
      }
    } catch { /* Keep the game playable through disconnects and deploys. */ }
    finally { checking = false; }
  }
  async function start() {
    if (sw) {
      sw.addEventListener("message", event => {
        if (event.data?.type !== "PUTT_VERSION") return;
        const build = event.data.build;
        if (event.source === sw.controller && restarting && build !== current) {
          clearTimeout(timer);
          location.reload();
        } else if (event.source === registration?.waiting || event.source === sw.controller) {
          show(build);
        }
      });
      sw.addEventListener("controllerchange", () => identify(sw.controller));
      try {
        registration = await sw.register("./sw.js",{updateViaCache:"none"});
        registration.addEventListener("updatefound", () => watch(registration.installing));
        watch(registration.installing);
        inspect();
      } catch { /* Plain hosting can still use the version file. */ }
    }
    if (!registration) check();
    setInterval(check,45000);
    document.addEventListener("visibilitychange",check);
    addEventListener("online",check);
    addEventListener("pageshow",e => { if (e.persisted) check(); });
  }
  start();
})();
