/* Landing view of index.html: fills icons and tool buttons, runs the hero demo and the
   glyph field, and powers the "Try it" box. Tools open in the toolbox view (#home, #<tool id>). */
(function () {
  "use strict";
  const u = DP.u, $ = u.$, $$ = u.$$, esc = u.esc;
  const toolUrl = (id) => u.appHref(id);

  /* Hand a value over to the toolbox: it opens the tool with this as the draft */
  function handOver(id, value) {
    if (value && typeof value === "object" && "input" in value) {
      if (value.opts) u.store.set("opt." + id, Object.assign(u.store.get("opt." + id, {}), value.opts));
      value = value.input;
    }
    if (value != null) u.store.set("draft." + id, String(value));
  }

  /* ---------- theme ---------- */
  const eff = () => document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  function paintTheme() { const b = $("#lThemeBtn"); const d = eff() === "dark"; b.innerHTML = DP.icon(d ? "sun" : "moon"); b.setAttribute("aria-label", d ? "Switch to light theme" : "Switch to dark theme"); }

  /* ---------- demo scenes, computed with the real tool logic ---------- */
  function scenes() {
    const now = Math.floor(Date.now() / 1000), exp = now + 86400 * 30;
    const jwt = u.b64url(JSON.stringify({ alg: "HS256", typ: "JWT" })) + "." + u.b64url(JSON.stringify({ sub: "user_4821", role: "admin", exp })) + ".kQ9x2Lw3T8bRzPpYc6eA1s9k";
    const ts = 1761100000, d = new Date(ts * 1000);
    const col = u.parseColor("#E8590C"), hsl = u.rgbToHsl(col);
    const cronWords = DP.cron ? DP.cron.describe(DP.cron.parse("30 9 * * 1-5")) : "At 09:30, Monday to Friday";
    const k = (a, b) => `<span class="tk">${esc(a)}</span><span class="dim">: </span>${b}`, s = (v) => `<span class="ts">${esc(v)}</span>`, n = (v) => `<span class="tn">${esc(v)}</span>`;
    return [
      { tool: "jwt", input: jwt, why: "JWT detected", lines: [k("sub", s('"user_4821"')), k("role", s('"admin"')), k("exp", n(exp) + ` <span class="dim">// ${esc(u.relTime(exp * 1000))}</span>`)], badge: ["ok", "Never left this tab"] },
      { tool: "timestamp", input: String(ts), why: "Unix seconds", lines: [k("UTC", s(d.toISOString())), k("India", s(u.fmtDate(d, "Asia/Kolkata"))), k("New York", s(u.fmtDate(d, "America/New_York")))], badge: ["ok", u.relTime(ts * 1000)] },
      { tool: "cron", input: "30 9 * * 1-5", why: "Cron schedule", lines: [`<span class="dim">→ </span>${s(cronWords)}`, k("fields", n("min hour day month weekday")), k("next", s("the next 10 runs, in your time zone"))], badge: ["ok", "Valid schedule"] },
      { tool: "curl", input: "curl -X POST https://api.acme.dev/v1/orders -H 'Content-Type: application/json' -d '{\"qty\":1}'", why: "cURL command", lines: [`<span class="tk">await</span> fetch(${s('"https://api.acme.dev/v1/orders"')}, {`, `  method: ${s('"POST"')},`, `  body: JSON.stringify({ qty: ${n(1)} })`], badge: ["ok", "fetch, axios, Python, Go, PHP"] },
      { tool: "color", input: "#E8590C", why: "Colour detected", lines: [k("rgb", s(`rgb(${col.r}, ${col.g}, ${col.b})`)), k("hsl", s(`hsl(${hsl.h} ${hsl.s}% ${hsl.l}%)`)), k("on white", n(u.contrast(col, { r: 255, g: 255, b: 255 }).toFixed(2) + ":1"))], swatch: "#E8590C", badge: ["warn", "Too light for small text"] },
      { tool: "chmod", input: "755", why: "Permission number", lines: [`<span class="dim">→ </span>${s("rwxr-xr-x")}`, k("owner", s("read, write, run")), k("others", s("read, run"))], badge: ["ok", "chmod 755 deploy.sh"] }
    ].filter((sc) => DP.byId(sc.tool));
  }
  function demo(root) {
    const list = scenes();
    const typed = $(".typed", root), out = $(".demo-out", root), chip = $(".route-chip", root), steps = $(".demo-steps", root), openBtn = $(".demo-open", root), badge = $(".demo-badge-out", root);
    let i = 0, timers = [], paused = false;
    steps.innerHTML = list.map((sc, k) => { const t = DP.byId(sc.tool); return `<button type="button" class="step" data-k="${k}" aria-label="Show the ${esc(t.name)} demo" title="${esc(t.name)}" data-cat="${t.cat}">${DP.icon(t.icon)}</button>`; }).join("");
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const clear = () => { timers.forEach(clearTimeout); timers = []; };
    function show(k, instant) {
      clear(); i = k;
      const sc = list[k], t = DP.byId(sc.tool);
      root.dataset.cat = t.cat;
      $$(".step", steps).forEach((b, j) => b.setAttribute("aria-current", j === k ? "true" : "false"));
      chip.innerHTML = DP.icon(t.icon) + `<span>${esc(sc.why)}</span><span class="dim">→</span><b>${esc(t.name)}</b>`;
      openBtn.innerHTML = `Try it in ${esc(t.name)} ${DP.icon("arrow-right")}`;
      openBtn.href = toolUrl(sc.tool); openBtn.onclick = () => handOver(sc.tool, sc.input);
      out.innerHTML = (sc.swatch ? `<span class="swatch" style="background:${sc.swatch}"></span>` : "") + sc.lines.map((l, j) => `<div class="ln" style="--j:${j}">${l}</div>`).join("");
      badge.className = "demo-badge-out pill " + sc.badge[0]; badge.textContent = sc.badge[1];
      root.classList.remove("routed", "done");
      if (instant || u.reduced()) { typed.textContent = sc.input; root.classList.add("routed", "done"); if (!u.reduced()) later(next, 5200); return; }
      typed.textContent = "";
      const text = sc.input, step = Math.max(8, Math.min(34, 1100 / text.length));
      let c = 0;
      const type = () => { c++; typed.textContent = text.slice(0, c); if (c < text.length) later(type, step); else { later(() => root.classList.add("routed"), 260); later(() => root.classList.add("done"), 640); later(next, 4600); } };
      later(type, 380);
    }
    function next() { if (paused) { later(next, 1200); return; } show((i + 1) % list.length); }
    steps.addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (b) show(+b.dataset.k, true); });
    root.addEventListener("pointerenter", () => (paused = true)); root.addEventListener("pointerleave", () => (paused = false));
    root.addEventListener("focusin", () => (paused = true)); root.addEventListener("focusout", () => (paused = false));
    show(0, u.reduced());
  }

  /* ---------- floating glyph field behind the hero ---------- */
  function glyphField(canvas) {
    const ctx = canvas.getContext("2d");
    const glyphs = ["{ }", "</>", "#", "64", ".*", "±", "0x", "=>", "[ ]", "%20", "&&", "~/", "::", "!=", "λ", "∅", "UTC", "JWT", "rgb", "755", "curl", "SHA"];
    let w = 0, h = 0, parts = [], raf = 0, visible = true, mouse = { x: -999, y: -999 }, ink = "#000", acc = "#f60";
    const colors = () => { const cs = getComputedStyle(document.documentElement); ink = cs.getPropertyValue("--ink").trim() || "#222"; acc = cs.getPropertyValue("--accent").trim() || "#e8590c"; };
    function resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = u.clamp(Math.round((w * h) / 15000), 18, 90);
      parts = Array.from({ length: count }, () => ({ x: Math.random() * w, y: Math.random() * h, z: 0.25 + Math.random() * 0.75, g: glyphs[Math.floor(Math.random() * glyphs.length)], r: (Math.random() - 0.5) * 0.4, ph: Math.random() * 6.28 }));
      draw(0);
    }
    function draw(dt) {
      ctx.clearRect(0, 0, w, h); ctx.textAlign = "center"; ctx.textBaseline = "middle";
      for (const p of parts) {
        p.y -= p.z * 0.12 * dt; p.ph += 0.0006 * dt;
        if (p.y < -24) { p.y = h + 24; p.x = Math.random() * w; }
        const x = p.x + Math.sin(p.ph) * 10 * p.z, dx = x - mouse.x, dy = p.y - mouse.y, near = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / 170);
        ctx.font = `600 ${Math.round(10 + p.z * 10)}px "JetBrains Mono Variable", ui-monospace, monospace`;
        ctx.globalAlpha = 0.05 + p.z * 0.08 + near * 0.55; ctx.fillStyle = near > 0.15 ? acc : ink;
        ctx.save(); ctx.translate(x, p.y); ctx.rotate(p.r + near * 0.3); ctx.fillText(p.g, 0, 0); ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
    let last = performance.now();
    const loop = (t) => { const dt = Math.min(48, t - last); last = t; draw(dt); raf = requestAnimationFrame(loop); };
    const start = () => { if (u.reduced() || raf || !visible || document.hidden) return; last = performance.now(); raf = requestAnimationFrame(loop); };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    colors(); resize();
    if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
    if (window.IntersectionObserver) new IntersectionObserver((en) => { visible = en[0].isIntersecting; visible ? start() : stop(); }).observe(canvas);
    const host = canvas.parentElement;
    host.addEventListener("pointermove", (e) => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; if (u.reduced()) draw(0); });
    host.addEventListener("pointerleave", () => { mouse.x = mouse.y = -999; if (u.reduced()) draw(0); });
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
    document.addEventListener("dp:theme", () => { colors(); draw(0); });
    start();
  }

  /* ---------- count up ---------- */
  function countUp() {
    if (u.reduced()) return;
    const io = window.IntersectionObserver ? new IntersectionObserver((en) => en.forEach((e) => { if (!e.isIntersecting) return; io.unobserve(e.target); run(e.target); })) : null;
    const run = (el) => { const end = +el.dataset.count, t0 = performance.now(); const tick = (t) => { const p = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(end * e); if (p < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); };
    $$("[data-count]").forEach((el) => (io ? io.observe(el) : run(el)));
  }

  /* ---------- try box ---------- */
  function tryBox() {
    const inp = $("#tryIn"), out = $("#tryOut");
    const samples = [["JWT", scenes()[0] ? scenes()[0].input : ""], ["Timestamp", "1761100000"], ["cURL", "curl https://api.acme.dev/v1/users/4821 -H 'Authorization: Bearer abc123'"], ["Cron", "*/15 9-18 * * 1-5"], ["Colour", "rgb(47, 111, 235)"], ["Base64", u.bytesToB64(u.enc.encode("Hello, வணக்கம்!"))]];
    $(".try-samples").insertAdjacentHTML("beforeend", samples.map(([l], i) => `<button type="button" class="chip-btn sm" data-s="${i}">${l}</button>`).join(""));
    $$("[data-s]").forEach((b) => b.addEventListener("click", () => { inp.value = samples[+b.dataset.s][1]; show(); inp.focus(); }));
    function show() {
      const v = inp.value;
      if (!v.trim()) { out.innerHTML = `<div class="detect-none">${DP.icon("paste")}Suggestions appear here as soon as you paste.</div>`; return; }
      const hits = DP.detect(v).slice(0, 3);
      out.innerHTML = hits.length ? hits.map((h, i) => { const t = DP.byId(h.id); return `<a class="detect-row${i === 0 ? " best" : ""}" href="${toolUrl(t.id)}" target="_self" data-hit="${i}" data-cat="${t.cat}"><span class="ti">${DP.icon(t.icon)}</span><span class="why"><b>${esc(h.why)}</b><small>${esc(h.sub || t.desc)}</small></span><span class="go">Open ${esc(t.name)} ${DP.icon("arrow-right")}</span></a>`; }).join("")
        : `<div class="detect-none">${DP.icon("help")}Not sure what that is. <a href="${u.appHref()}" target="_self">Browse all tools</a> instead.</div>`;
      $$("[data-hit]", out).forEach((a) => a.addEventListener("click", () => handOver(hits[+a.dataset.hit].id, hits[+a.dataset.hit].value)));
    }
    inp.addEventListener("input", show);
  }

  /* ---------- boot ---------- */

  /* Footer: sites from the same maker. On mouse or keyboard focus a preview card opens above the link.
     The preview image loads only on first open, so the landing page itself makes no outside requests. */
  function makerLinks() {
    const fine = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches;
    $$(".maker-item").forEach((item) => {
      const link = $(".maker-link", item), pop = $(".maker-pop", item), img = $("img", item);
      let timer = 0;
      function place() {
        item.style.setProperty("--shift", "0px");
        const r = pop.getBoundingClientRect(), pad = 12;
        let shift = 0;
        if (r.left < pad) shift = pad - r.left;
        else if (r.right > innerWidth - pad) shift = innerWidth - pad - r.right;
        item.style.setProperty("--shift", Math.round(shift) + "px");
      }
      function open() {
        if (!fine) return;
        clearTimeout(timer);
        if (!img.getAttribute("src")) {
          img.addEventListener("load", () => img.classList.add("ok"), { once: true });
          img.src = link.dataset.preview;
        }
        $$(".maker-item.open").forEach((x) => x !== item && x.classList.remove("open"));
        item.classList.add("open");
        place();
      }
      function close() { timer = setTimeout(() => item.classList.remove("open"), 80); }
      item.addEventListener("pointerenter", open);
      item.addEventListener("pointerleave", close);
      link.addEventListener("focus", open);
      link.addEventListener("blur", close);
      link.addEventListener("keydown", (e) => { if (e.key === "Escape") item.classList.remove("open"); });
    });
  }

  const boot = function () {
    paintTheme();
    document.addEventListener("dp:theme", paintTheme);
    $("#lThemeBtn").addEventListener("click", () => { const n = eff() === "dark" ? "light" : "dark"; document.documentElement.dataset.theme = n; u.store.set("theme", n); paintTheme(); document.dispatchEvent(new CustomEvent("dp:theme")); });
    try { matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { paintTheme(); document.dispatchEvent(new CustomEvent("dp:theme")); }); } catch (e) {}
    $$("[data-icon]").forEach((el) => { el.outerHTML = DP.icon(el.dataset.icon); });
    makerLinks();
    $$("[data-total]").forEach((el) => (el.textContent = DP.tools.length));
    $$(".tool-btn[data-tool]").forEach((a) => { const t = DP.byId(a.dataset.tool); if (!t) { a.remove(); return; } a.href = toolUrl(t.id); a.target = "_self"; a.dataset.cat = t.cat; a.innerHTML = `<span class="ti">${DP.icon(t.icon)}</span><span>${esc(t.name)}</span>`; a.title = t.desc; });
    $("[data-cats]").innerHTML = DP.cats.map((c) => { const list = DP.toolsIn(c.id); return `<a class="cat-card" href="${u.appHref("c-" + c.id)}" target="_self" data-cat="${c.id}"><span class="ti lg">${DP.icon(c.icon)}</span><span class="cc-words"><b>${esc(c.name)}</b><span class="dim">${esc(c.blurb)}</span><span class="cc-ex">${list.slice(0, 4).map((t) => esc(t.name)).join(" · ")}</span></span><span class="cc-count mono">${list.length}</span>${DP.icon("arrow-right", "cc-go")}</a>`; }).join("");
    demo($(".demo")); glyphField($(".hero-field")); countUp(); tryBox();
    document.documentElement.classList.add("ready");
  };
  DP.landingBoot = boot;
})();
