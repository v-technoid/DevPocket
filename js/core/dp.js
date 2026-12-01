/* DevPocket core: namespace, registry and shared helpers.
   Every other script attaches to window.DP. Classic scripts (no modules) so the app
   also runs when opened straight from disk with file://. */
(function () {
  "use strict";
  const DP = (window.DP = window.DP || {});
  DP.version = "2.2.0";
  DP.cats = [];
  DP.tools = [];

  /* ---------- registry ---------- */
  DP.category = function (c) { DP.cats.push(c); };
  DP.register = function (t) {
    if (!t.id || !t.cat) throw new Error("Tool needs id and cat");
    t.keywords = t.keywords || "";
    t.short = t.short || t.name;
    DP.tools.push(t);
  };
  DP.byId = (id) => DP.tools.find((t) => t.id === id);
  DP.catById = (id) => DP.cats.find((c) => c.id === id);
  DP.toolsIn = (cat) => DP.tools.filter((t) => t.cat === cat);

  /* ---------- smart paste: every tool may provide detect(text) ---------- */
  DP.detect = function (raw) {
    const s = String(raw || "").trim();
    if (!s) return [];
    const hits = [];
    DP.tools.forEach((t) => {
      if (!t.detect) return;
      try { const h = t.detect(s, raw); if (h && h.score > 0) hits.push(Object.assign({ id: t.id, value: s }, h)); } catch (e) {}
    });
    hits.sort((a, b) => b.score - a.score);
    return hits;
  };

  /* ---------- DOM helpers ---------- */
  const u = (DP.u = {});
  u.$ = (s, r) => (r || document).querySelector(s);
  u.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  u.esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  u.attr = (s) => u.esc(s).replace(/"/g, "&quot;");
  u.el = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  u.debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  u.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  u.isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  u.MOD = u.isMac ? "⌘" : "Ctrl";
  /* Links between the two views of index.html. The router (js/core/router.js) handles them. */
  u.landingHref = "#welcome";
  u.appHref = (h) => "#" + (h || "home");
  /* The service worker container, or null where it is missing or blocked (sandboxed frames throw on access). */
  u.sw = () => { try { return /^https?:$/.test(location.protocol) && "serviceWorker" in navigator ? navigator.serviceWorker : null; } catch (e) { return null; } };
  u.reduced = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- storage that never throws ---------- */
  u.store = {
    get(k, d) { try { const v = localStorage.getItem("devpocket." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("devpocket." + k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem("devpocket." + k); } catch (e) {} },
    keys() { try { return Object.keys(localStorage).filter((k) => k.startsWith("devpocket.")).map((k) => k.slice(10)); } catch (e) { return []; } }
  };

  /* ---------- toast and clipboard ---------- */
  u.toast = function (msg) {
    let t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg; t.classList.add("show");
    clearTimeout(u.toast._t); u.toast._t = setTimeout(() => t.classList.remove("show"), 1800);
  };
  u.copy = function (text, btn) {
    if (text == null || text === "") { u.toast("Nothing to copy yet"); return; }
    text = String(text);
    const done = () => {
      u.toast("Copied to clipboard");
      if (btn) { btn.classList.add("done"); const old = btn.innerHTML; if (btn.classList.contains("copy")) btn.innerHTML = DP.icon("check"); setTimeout(() => { btn.classList.remove("done"); if (btn.classList.contains("copy")) btn.innerHTML = old; }, 1200); }
    };
    const fallback = () => {
      const ta = document.createElement("textarea"); ta.value = text; ta.style.cssText = "position:fixed;opacity:0;left:0;top:0";
      document.body.appendChild(ta); ta.select(); let ok = false;
      try { ok = document.execCommand("copy"); } catch (e) {}
      ta.remove(); ok ? done() : u.toast("Select the text and press " + u.MOD + " C to copy");
    };
    try { navigator.clipboard.writeText(text).then(done, fallback); } catch (e) { fallback(); }
  };
  u.copyBtn = function (getter, label) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "copy"; b.innerHTML = DP.icon("copy");
    b.setAttribute("aria-label", label || "Copy"); b.title = label || "Copy";
    b.addEventListener("click", (e) => { e.stopPropagation(); u.copy(typeof getter === "function" ? getter() : getter, b); });
    return b;
  };

  /* ---------- text and bytes ---------- */
  u.enc = new TextEncoder();
  u.dec = new TextDecoder("utf-8");
  u.bytesToB64 = function (bytes) { let bin = ""; const CH = 0x8000; for (let i = 0; i < bytes.length; i += CH) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH)); return btoa(bin); };
  u.b64ToBytes = function (b64) { let s = b64.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; const bin = atob(s); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; };
  u.b64url = (str) => u.bytesToB64(u.enc.encode(str)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  u.toHex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  u.bytes = (n) => n < 1024 ? n + " B" : n < 1048576 ? (n / 1024).toFixed(1) + " KB" : (n / 1048576).toFixed(2) + " MB";
  u.rand = (n) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
  u.pick = (arr) => arr[u.rand(arr.length)];

  /* JSON syntax colouring for display */
  u.hlJSON = function (str) {
    return u.esc(str).replace(/("(\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false)\b|\bnull\b|-?\d+(?:\.\d+)?(?:[eE][+\-]?\d+)?)/g, (m) => {
      let c = "tn";
      if (/^"/.test(m)) c = /:$/.test(m) ? "tk" : "ts";
      else if (/true|false/.test(m)) c = "tb";
      else if (/null/.test(m)) c = "tz";
      return '<span class="' + c + '">' + m + "</span>";
    });
  };

  /* Relative time like "in 3 days" */
  const rtf = typeof Intl !== "undefined" && Intl.RelativeTimeFormat ? new Intl.RelativeTimeFormat("en", { numeric: "auto" }) : null;
  u.relTime = function (ms) {
    const diff = ms - Date.now(), abs = Math.abs(diff);
    const units = [["year", 31536e6], ["month", 2592e6], ["week", 6048e5], ["day", 864e5], ["hour", 36e5], ["minute", 6e4], ["second", 1e3]];
    for (const [unit, size] of units) if (abs >= size || unit === "second") { const v = Math.round(diff / size); return rtf ? rtf.format(v, unit) : v + " " + unit + "s"; }
  };

  /* Split any identifier or phrase into words */
  u.words = (s) => s.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/[_\-.\/\\]+/g, " ").replace(/[^\p{L}\p{N}\s]+/gu, " ").trim().split(/\s+/).filter(Boolean);
  u.cap = (w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : "");

  /* Longest common subsequence diff over arrays. Returns null when too large. */
  u.lcsOps = function (a, b, eq) {
    const n = a.length, m = b.length;
    if ((n + 1) * (m + 1) > 6e6) return null;
    const W = m + 1, dp = new Uint32Array((n + 1) * W);
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
      dp[i * W + j] = eq(a[i], b[j]) ? dp[(i + 1) * W + j + 1] + 1 : Math.max(dp[(i + 1) * W + j], dp[i * W + j + 1]);
    const ops = []; let i = 0, j = 0;
    while (i < n && j < m) {
      if (eq(a[i], b[j])) { ops.push(["=", a[i], b[j], i, j]); i++; j++; }
      else if (dp[(i + 1) * W + j] >= dp[i * W + j + 1]) { ops.push(["-", a[i], null, i, -1]); i++; }
      else { ops.push(["+", null, b[j], -1, j]); j++; }
    }
    while (i < n) { ops.push(["-", a[i], null, i, -1]); i++; }
    while (j < m) { ops.push(["+", null, b[j], -1, j]); j++; }
    return ops;
  };

  /* MD5 for checksums (Web Crypto has no MD5) */
  u.md5 = function (bytes) {
    const S = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
    const K = new Uint32Array(64); for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0;
    const len = bytes.length, nBlocks = ((len + 8) >> 6) + 1, w = new Uint32Array(nBlocks * 16);
    for (let i = 0; i < len; i++) w[i >> 2] |= bytes[i] << ((i % 4) * 8);
    w[len >> 2] |= 0x80 << ((len % 4) * 8);
    w[nBlocks * 16 - 2] = (len * 8) >>> 0; w[nBlocks * 16 - 1] = Math.floor(len / 536870912) >>> 0;
    let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    for (let blk = 0; blk < nBlocks; blk++) {
      let A = a0, B = b0, C = c0, D = d0;
      for (let i = 0; i < 64; i++) {
        let F, g;
        if (i < 16) { F = (B & C) | (~B & D); g = i; }
        else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
        else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
        else { F = C ^ (B | ~D); g = (7 * i) % 16; }
        const tmp = D; D = C; C = B;
        const x = (A + F + K[i] + w[blk * 16 + g]) >>> 0;
        B = (B + ((x << S[i]) | (x >>> (32 - S[i])))) >>> 0; A = tmp;
      }
      a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
    }
    return [a0, b0, c0, d0].map((v) => { let s = ""; for (let i = 0; i < 4; i++) s += ((v >>> (i * 8)) & 255).toString(16).padStart(2, "0"); return s; }).join("");
  };

  /* Colour parsing shared by design tools and smart paste */
  u.parseColor = function (input) {
    const s = String(input).trim();
    let m;
    if ((m = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(s))) {
      let h = m[1]; if (h.length <= 4) h = h.split("").map((c) => c + c).join("");
      return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length === 8 ? +(parseInt(h.slice(6, 8), 16) / 255).toFixed(3) : 1 };
    }
    if ((m = /^rgba?\(\s*([\d.]+%?)[\s,]+([\d.]+%?)[\s,]+([\d.]+%?)(?:[\s,/]+([\d.]+%?))?\s*\)$/i.exec(s))) {
      const ch = (v) => (v.endsWith("%") ? parseFloat(v) * 2.55 : parseFloat(v));
      const al = m[4] == null ? 1 : m[4].endsWith("%") ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
      return { r: Math.round(ch(m[1])), g: Math.round(ch(m[2])), b: Math.round(ch(m[3])), a: al };
    }
    if ((m = /^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%(?:[\s,/]+([\d.]+%?))?\s*\)$/i.exec(s))) {
      const rgb = u.hslToRgb(+m[1], +m[2], +m[3]);
      rgb.a = m[4] == null ? 1 : m[4].endsWith("%") ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
      return rgb;
    }
    if (/^[a-z]{3,20}$/i.test(s)) {
      const c = document.createElement("canvas").getContext("2d");
      c.fillStyle = "#010203"; c.fillStyle = s;
      if (c.fillStyle !== "#010203" || s.toLowerCase() === "#010203") return u.parseColor(c.fillStyle);
    }
    return null;
  };
  u.hslToRgb = function (h, s, l) {
    s /= 100; l /= 100;
    const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return { r: Math.round(f(0) * 255), g: Math.round(f(8) * 255), b: Math.round(f(4) * 255) };
  };
  u.rgbToHsl = function ({ r, g, b }) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    let h = 0, s = 0;
    if (max !== min) {
      const d = max - min; s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60;
    }
    return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
  };
  u.hex = ({ r, g, b, a }) => "#" + [r, g, b].map((v) => u.clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("") + (a != null && a < 1 ? Math.round(a * 255).toString(16).padStart(2, "0") : "");
  u.luminance = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  u.contrast = (a, b) => { const L1 = u.luminance(a), L2 = u.luminance(b); return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05); };

  /* Date formatting helpers */
  u.pad = (n, w) => String(n).padStart(w || 2, "0");
  u.fmtDate = (d, tz) => d.toLocaleString("en-GB", { timeZone: tz, weekday: "short", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
})();
