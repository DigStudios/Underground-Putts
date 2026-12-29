function panel(h, cb) {
  $("pc").innerHTML = h;
  $("panel").hidden = false;
  $("x") &&
    ($("x").onclick = () => {
      $("panel").hidden = true;
      cb && cb();
    });
  $("pc")
    .querySelectorAll("[data-go]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          $("panel").hidden = true;
          cb && cb();
        }),
    );
}
function toast(t, ms = 1600) {
  const e = $("toast");
  e.textContent = t;
  e.classList.toggle("oob", t === "Out of bounds");
  e.style.opacity = 1;
  clearTimeout(toastT);
  toastT = setTimeout(() => (e.style.opacity = 0), ms);
}
