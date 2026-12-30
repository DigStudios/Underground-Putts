// 01-helpers.js - Small shortcuts: find elements, save/load, password hashing
const $ = (id) => document.getElementById(id),
  COL = ["#ffffff","#ff987b","#69eafa","#ffdf62","#c7a0ff","#99ff8d","#ff91cd","#a1c4ff","#ffb057","#b6ffef","#fc7474","#e4fc5c"];
const ls = (k, d) => {
    try {
      return JSON.parse(localStorage.getItem(k)) ?? d;
    } catch (e) {
      return d;
    }
  },
  sv = (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  };
async function hash(s) {
  try {
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
    return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
  } catch (e) {
    let h = 5381;
    for (const c of s) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
    return "" + h;
  }
}
const BALL = 0.0637; // ball radius
