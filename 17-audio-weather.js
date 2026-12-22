// 17-audio-weather.js - Phase 7: sound effects, music, weather, time of day
const SET = Object.assign({ sfx: 0.5, music: 0.2, sharp: true, contrast: false, big: false, calm: false }, ls("bg_set", {}));
let AC = null, rain = null, noteNo = 0;
function beep(freq, time, vol, type = "sine", end = freq) {
  if (!AC || vol <= 0) return;
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(end, t + time);
  g.gain.setValueAtTime(vol * 0.3, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + time);
  o.connect(g).connect(AC.destination);
  o.start();
  o.stop(t + time);
}
// browsers only allow sound after a click or key press
function startAudio() {
  if (AC) return AC.resume();
  if(!window.AudioContext && !window.webkitAudioContext) return;
  AC = new (window.AudioContext || window.webkitAudioContext)();
  setInterval(() => beep([262, 330, 392, 440, 523, 440, 392, 330][noteNo++ % 8], 0.9, SET.music * 0.4), 600);
}
addEventListener("pointerdown", startAudio);
addEventListener("keydown", startAudio);

function applyWeather() {
  scene.background.set(THEMES[COURSE].sky);
  scene.fog.color.set(THEMES[COURSE].sky);
}
const baseLoad = load;
load = function () { baseLoad(); applyWeather(); };
const baseToast = toast;
toast = function (t, ms) {
  if (t.startsWith("Splash")) beep(500, 0.4, SET.sfx, "sawtooth", 60);
  baseToast(t, ms);
};
const baseRelease = release;
release = function () {
  const before = state;
  baseRelease();
  if (before == "aim" && state == "roll") beep(220, 0.15, SET.sfx, "square", 90);
};

const baseTick = tick;
let wasDone = new WeakSet();
tick = function (dt) {
  if (rain && P[turn]) {
    rain.position.set(P[turn].x, (rain.position.y - dt * 9) % 3, P[turn].z);
  }
  P.forEach((p) => {
    if (p.done && !wasDone.has(p)) { wasDone.add(p); beep(523, 0.5, SET.sfx, "triangle", 1046); }
    if (!p.done) wasDone.delete(p);
  });
  baseTick(dt);
};
