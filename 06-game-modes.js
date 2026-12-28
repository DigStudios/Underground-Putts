// 06-game-modes.js - Stroke play only
const mobileGPU=matchMedia("(pointer:coarse)").matches || innerWidth<700;
let simLeft=0, began=false;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
