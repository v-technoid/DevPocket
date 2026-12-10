/* App shell: sidebar, routing, tool screens, pins, history, command palette,
   smart paste, keyboard shortcuts, theme and the status bar. */
(function () {
  "use strict";
  const u = DP.u, $ = u.$, $$ = u.$$, esc = u.esc, store = u.store;
  const app = (DP.app = {});
  let current = null, currentApi = null, leaveFns = [];

  /* ---------- pins and history ---------- */
  const pins = (app.pins = () => store.get("pins", ["json", "jwt", "timestamp", "regex", "color"]).filter((id) => DP.byId(id)));
  app.togglePin = function (id) {
    const p = pins(), i = p.indexOf(id);
    i >= 0 ? p.splice(i, 1) : p.push(id);
    store.set("pins", p); renderNav(); return p.includes(id);
  };
  const getHist = (id) => store.get("hist." + id, []);
  function pushHist(id, v) {
    if (v == null) return; v = String(v);
    if (!v.trim() || v.length > 20000) return;
    const h = getHist(id).filter((x) => x.v !== v);
    h.unshift({ v, t: Date.now() });
    store.set("hist." + id, h.slice(0, 10));
  }

  /* ---------- sidebar ---------- */
  function navItem(t, q) {
    return `<button class="nav-item" type="button" data-id="${t.id}" data-cat="${t.cat}"${current === t.id ? ' aria-current="page"' : ""}>
      <span class="ti">${DP.icon(t.icon)}</span><span class="nm">${esc(t.name)}</span>${q && pins().includes(t.id) ? `<span class="pin-dot" title="Pinned">${DP.icon("pin")}</span>` : ""}</button>`;
  }
  function renderNav() {
    const q = $("#sideFilter").value.trim().toLowerCase();
    const match = (t) => !q || (t.name + " " + t.keywords + " " + t.id + " " + DP.catById(t.cat).name).toLowerCase().includes(q);
    const collapsed = store.get("collapsed", {});
    let html = "";
    if (!q) {
      const p = pins().map(DP.byId);
      html += `<div class="nav-group"><div class="nav-h static">${DP.icon("pin")}<span>Pinned</span><span class="count">${p.length}</span></div>
        <div class="nav-list">${p.length ? p.map((t) => navItem(t)).join("") : '<div class="nav-empty">Pin a tool to keep it here</div>'}</div></div>`;
    }
    DP.cats.forEach((c) => {
      const list = DP.toolsIn(c.id).filter(match);
      if (!list.length) return;
      const closed = !q && collapsed[c.id] && !list.some((t) => t.id === current);
      html += `<div class="nav-group" data-cat="${c.id}">
        <button class="nav-h" type="button" data-toggle="${c.id}" aria-expanded="${!closed}"><span class="ci">${DP.icon(c.icon)}</span><span>${esc(c.name)}</span><span class="count">${list.length}</span>${DP.icon("chevron", "chev")}</button>
        <div class="nav-list"${closed ? " hidden" : ""}>${list.map((t) => navItem(t, q)).join("")}</div></div>`;
    });
    if (q && !DP.tools.some(match)) html = `<div class="nav-empty">No tool matches “${esc(q)}”. Try json, time or color.</div>`;
    $("#nav").innerHTML = html;
  }
  app.renderNav = renderNav;

  /* ---------- breadcrumb ---------- */
  function setCrumb(t, cat) {
    const c = t ? DP.catById(t.cat) : cat ? DP.catById(cat) : null;
    $("#crumb").innerHTML = t
      ? `<button type="button" class="crumb-link" data-home>Tools</button><span class="sep">/</span><button type="button" class="crumb-link" data-cat-link="${c.id}">${esc(c.name)}</button><span class="sep">/</span><b>${esc(t.name)}</b>`
      : c ? `<button type="button" class="crumb-link" data-home>Tools</button><span class="sep">/</span><b>${esc(c.name)}</b>`
      : `<b>Home</b><span class="sep">·</span><span class="dim">${DP.tools.length} tools, all offline</span>`;
  }

  /* ---------- drawer (mobile) ---------- */
  const openDrawer = () => { $("#side").classList.add("open"); $("#scrim").classList.add("show"); };
  const closeDrawer = () => { $("#side").classList.remove("open"); $("#scrim").classList.remove("show"); };

  function leave() { leaveFns.forEach((f) => { try { f(); } catch (e) {} }); leaveFns = []; }
  function setHash(h) { if (!h) h = "home"; try { history.replaceState(null, "", h ? "#" + h : location.pathname + location.search); } catch (e) {} if (DP.report) DP.report(h, false); }

  /* ---------- home ---------- */
  app.home = function (cat) {
    leave(); closeDrawer();
    current = null; currentApi = null;
    DP.home.render($("#view"), { cat: cat || null, onLeave: (f) => leaveFns.push(f) });
    renderNav(); setCrumb(null, cat);
    setHash(cat ? "c-" + cat : "");
    store.set("last", cat ? "c-" + cat : "home");
    window.scrollTo(0, 0);
  };

  /* ---------- tool screen ---------- */
  function shell(t) {
    const c = DP.catById(t.cat), pinned = pins().includes(t.id);
    const siblings = DP.toolsIn(t.cat).filter((x) => x.id !== t.id);
    return u.el(`
      <section class="tool" data-cat="${t.cat}" aria-labelledby="tt-${t.id}">
        <header class="tool-head">
          <div class="tool-title">
            <div class="tool-icon">${DP.icon(t.icon)}</div>
            <div class="tool-words">
              <button type="button" class="eyebrow" data-cat-link="${c.id}">${DP.icon(c.icon)}${esc(c.name)}</button>
              <h1 id="tt-${t.id}">${esc(t.name)}</h1>
              <p>${esc(t.desc)}</p>
            </div>
          </div>
          <div class="tool-actions">
            ${t.example !== undefined ? `<button class="btn" type="button" data-act="example">${DP.icon("sparkles")}<span>Example</span></button>` : ""}
            <div class="pop"><button class="btn" type="button" data-act="history" aria-haspopup="true" aria-expanded="false">${DP.icon("history")}<span>History</span></button></div>
            <button class="btn" type="button" data-act="clear">${DP.icon("trash")}<span>Clear</span></button>
            <button class="btn" type="button" data-act="pin" aria-pressed="${pinned}">${DP.icon("pin")}<span>${pinned ? "Pinned" : "Pin"}</span></button>
          </div>
        </header>
        ${t.explain ? `<details class="explain"${store.get("explainOpen", false) ? " open" : ""}><summary>${DP.icon("help")}How and when to use ${esc(t.name)}</summary><div class="explain-body">${t.explain}</div></details>` : ""}
        <div class="tool-body"></div>
        ${siblings.length ? `<nav class="related" aria-label="More ${esc(c.name)} tools"><span class="related-h">More in ${esc(c.name)}</span><div class="related-list">${siblings.map((s) => `<button type="button" class="chip-btn" data-id="${s.id}" data-cat="${s.cat}">${DP.icon(s.icon)}${esc(s.name)}</button>`).join("")}</div></nav>` : ""}
      </section>`);
  }

  app.open = function (id, prefill) {
    const t = DP.byId(id);
    if (!t) return app.home();
    leave(); closeDrawer();
    current = id;
    const root = shell(t), view = $("#view");
    view.innerHTML = ""; view.appendChild(root);
    const body = $(".tool-body", root);
    const remember = u.debounce((v) => pushHist(id, v), 900);
    const api = {
      tool: t,
      remember(v) { remember(v); store.set("draft." + id, v); },
      onLeave(f) { leaveFns.push(f); }
    };
    let tapi;
    try { tapi = t.transform ? DP.ui.transform(t, body, api) : t.mount(body, api); }
    catch (e) { console.error(e); body.innerHTML = DP.ui.msg({ t: "bad", text: "This tool failed to start: " + e.message }); tapi = { run() {}, set() {}, get: () => "", copy: () => "", focus() {}, clear() {} }; }
    currentApi = tapi;

    const draft = store.get("draft." + id, null);
    if (prefill != null) { tapi.set(prefill); pushHist(id, tapi.get()); }
    else if (draft != null && String(draft).trim() && draft !== tapi.blank) tapi.set(draft);
    else if (tapi.hasInput === false && store.get("opt." + id, null)) tapi.run();
    else if (t.example !== undefined) tapi.set(t.example);
    else tapi.run();

    const act = (a) => $(`[data-act="${a}"]`, root);
    const ex = act("example");
    if (ex) ex.addEventListener("click", () => { tapi.set(t.example); u.toast("Example loaded"); });
    act("clear").addEventListener("click", () => { (tapi.clear || (() => tapi.set("")))(); store.del("draft." + id); tapi.focus && tapi.focus(); });
    act("pin").addEventListener("click", (e) => {
      const on = app.togglePin(id), b = e.currentTarget;
      b.setAttribute("aria-pressed", on); $("span", b).textContent = on ? "Pinned" : "Pin";
      u.toast(on ? t.name + " pinned" : t.name + " unpinned");
    });
    const hb = act("history");
    hb.addEventListener("click", (e) => {
      e.stopPropagation();
      const wrap = hb.parentElement, open = $(".pop-menu", wrap);
      if (open) { open.remove(); hb.setAttribute("aria-expanded", "false"); return; }
      const h = getHist(id);
      const label = (v) => (tapi.label ? tapi.label(v) : v).replace(/\s+/g, " ").slice(0, 90);
      const menu = u.el(`<div class="pop-menu" role="menu"><h4><span>Recent inputs</span><button class="btn sm ghost" type="button" data-clear>Clear</button></h4>
        ${h.length ? h.map((x, i) => `<button class="h-item" type="button" role="menuitem" data-i="${i}">${esc(label(x.v))}<small>${esc(u.relTime(x.t))}</small></button>`).join("") : '<div class="h-empty">Nothing yet. Inputs you type are kept here, on this device only.</div>'}</div>`);
      wrap.appendChild(menu); hb.setAttribute("aria-expanded", "true");
      menu.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (ev.target.closest("[data-clear]")) { store.set("hist." + id, []); menu.remove(); hb.setAttribute("aria-expanded", "false"); u.toast("History cleared"); return; }
        const it = ev.target.closest("[data-i]");
        if (it) { tapi.set(h[+it.dataset.i].v); menu.remove(); hb.setAttribute("aria-expanded", "false"); }
      });
    });
    const ex2 = $(".explain", root);
    if (ex2) ex2.addEventListener("toggle", () => store.set("explainOpen", ex2.open));

    renderNav(); setCrumb(t); setHash(id); store.set("last", id);
    window.scrollTo(0, 0);
  };

  /* Global delegated clicks: tool links, category links, home links */
  document.addEventListener("click", (e) => {
    if (document.body.classList.contains("landing")) return;
    const a = e.target.closest("[data-id]");
    if (a && !a.closest(".palette")) { e.preventDefault(); app.open(a.dataset.id); return; }
    const c = e.target.closest("[data-cat-link]");
    if (c) { app.home(c.dataset.catLink); return; }
    if (e.target.closest("[data-home]")) { app.home(); return; }
    const tg = e.target.closest("[data-toggle]");
    if (tg) {
      const col = store.get("collapsed", {}); col[tg.dataset.toggle] = tg.getAttribute("aria-expanded") === "true";
      store.set("collapsed", col); renderNav(); return;
    }
    $$(".pop-menu").forEach((m) => { const b = m.parentElement.querySelector("[aria-expanded]"); if (b) b.setAttribute("aria-expanded", "false"); m.remove(); });
  });

  /* ---------- smart paste anywhere ---------- */
  app.openHit = function (h) { app.open(h.id, h.value); };
  document.addEventListener("paste", (e) => {
    if (document.body.classList.contains("landing")) return;
    const tg = e.target;
    if (tg && tg.closest && tg.closest("input, textarea, select, [contenteditable]")) return;
    const text = (e.clipboardData || window.clipboardData) && (e.clipboardData || window.clipboardData).getData("text");
    if (!text || !text.trim()) return;
    e.preventDefault();
    const hits = DP.detect(text);
    if (!hits.length) { u.toast("Not sure what that is. Press " + u.MOD + " K to pick a tool."); return; }
    app.openHit(hits[0]);
    u.toast(hits[0].why + " → " + DP.byId(hits[0].id).name);
  });

  /* ---------- command palette ---------- */
  let pItems = [], pSel = 0;
  function commands() {
    const list = [
      { sec: "Actions", icon: effectiveTheme() === "dark" ? "sun" : "moon", name: "Switch to " + (effectiveTheme() === "dark" ? "light" : "dark") + " theme", desc: "Theme", run: toggleTheme },
      { sec: "Actions", icon: "home", name: "Go home", desc: "Smart paste and every tool", run: () => app.home() }
    ];
    if (current) {
      const t = DP.byId(current);
      list.push({ sec: "Actions", icon: "pin", name: (pins().includes(current) ? "Unpin " : "Pin ") + t.name, desc: "Pins", run: () => { const on = app.togglePin(current); const b = $('[data-act="pin"]'); if (b) { b.setAttribute("aria-pressed", on); $("span", b).textContent = on ? "Pinned" : "Pin"; } u.toast(on ? "Pinned" : "Unpinned"); } });
      if (t.example !== undefined) list.push({ sec: "Actions", icon: "sparkles", name: "Load example in " + t.name, desc: "Example", run: () => currentApi.set(t.example) });
      list.push({ sec: "Actions", icon: "copy", name: "Copy result", desc: u.MOD + " Shift C", run: () => u.copy(currentApi.copy()) });
    }
    list.push({ sec: "Actions", icon: "trash", name: "Clear all history and drafts on this device", desc: "Privacy", run: () => { store.keys().filter((k) => /^(hist|draft)\./.test(k)).forEach((k) => store.del(k)); u.toast("History and drafts cleared"); } });
    DP.cats.forEach((c) => list.push({ sec: "Categories", icon: c.icon, name: c.name, desc: DP.toolsIn(c.id).length + " tools", cat: c.id, run: () => app.home(c.id) }));
    return list;
  }
  function renderPalette() {
    const q = $("#paletteInput").value.trim().toLowerCase();
    const tools = DP.tools.map((t) => ({ sec: "Tools", icon: t.icon, name: t.name, desc: DP.catById(t.cat).name, cat: t.cat, hay: (t.name + " " + t.keywords + " " + t.id).toLowerCase(), run: () => app.open(t.id) }));
    const all = tools.concat(commands().map((c) => Object.assign({ hay: (c.name + " " + c.desc).toLowerCase() }, c)));
    const score = (it) => {
      if (!q) return 1;
      const n = it.name.toLowerCase();
      if (n.startsWith(q)) return 4;
      if (n.split(/\s+/).some((w) => w.startsWith(q))) return 3;
      if (it.hay.includes(q)) return 2;
      let i = 0; for (const ch of it.hay) { if (ch === q[i]) i++; if (i === q.length) return 1; }
      return 0;
    };
    pItems = all.map((it) => Object.assign(it, { s: score(it) })).filter((it) => it.s > 0);
    if (q) pItems.sort((a, b) => b.s - a.s); else pItems = pItems.filter((it) => it.sec !== "Tools" || pins().includes(DP.tools.find((t) => t.name === it.name).id)).concat(pItems.filter((it) => it.sec === "Tools" && !pins().includes(DP.tools.find((t) => t.name === it.name).id)));
    pSel = Math.min(pSel, Math.max(0, pItems.length - 1));
    let html = "", lastSec = "";
    pItems.slice(0, 80).forEach((it, i) => {
      if (!q && it.sec !== lastSec) { html += `<div class="p-sec">${it.sec}</div>`; lastSec = it.sec; }
      html += `<button class="p-item" type="button" role="option" data-pi="${i}" aria-selected="${i === pSel}"${it.cat ? ` data-cat="${it.cat}"` : ""}><span class="ti">${DP.icon(it.icon)}</span><span class="p-name">${esc(it.name)}</span><span class="p-desc">${esc(it.desc)}</span></button>`;
    });
    $("#paletteList").innerHTML = html || '<div class="nav-empty pad">Nothing matches. Try json, uuid or cron.</div>';
    const sel = $('#paletteList [aria-selected="true"]');
    if (sel) sel.scrollIntoView({ block: "nearest" });
  }
  app.openPalette = function () {
    $("#palette").hidden = false; $("#paletteInput").value = ""; pSel = 0; renderPalette();
    setTimeout(() => $("#paletteInput").focus(), 10);
  };
  const closePalette = () => { $("#palette").hidden = true; };

  /* ---------- theme ---------- */
  const effectiveTheme = () => document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  function paintThemeBtn() {
    const d = effectiveTheme() === "dark", b = $("#themeBtn");
    b.innerHTML = DP.icon(d ? "sun" : "moon");
    b.setAttribute("aria-label", d ? "Switch to light theme" : "Switch to dark theme"); b.title = d ? "Light theme" : "Dark theme";
  }
  function toggleTheme() {
    const next = effectiveTheme() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next; store.set("theme", next); paintThemeBtn();
    document.dispatchEvent(new CustomEvent("dp:theme"));
  }
  app.theme = effectiveTheme;

  /* ---------- status bar ---------- */
  function paintNet() {
    const on = navigator.onLine;
    $$(".net-dot").forEach((d) => d.classList.toggle("off", !on));
    $("#netText").textContent = on ? "Online · every tool also works offline" : "Offline · every tool still works";
    $("#sideNet").textContent = on ? "Ready for offline use" : "Offline mode";
  }
  function watchRequests() {
    let n = 0, a = 0; // a: anonymous analytics (Microsoft Clarity), counted on their own so nothing is hidden
    const paint = () => {
      const el = $("#privacy");
      el.innerHTML = DP.icon("shield") + `<span>${n} ${n === 1 ? "request" : "requests"} to other servers${a ? ` · ${a} analytics` : ""}</span>`;
      el.title = "Tools never contact other servers. Analytics requests go to Microsoft Clarity and carry no tool input.";
    };
    paint();
    try {
      new PerformanceObserver((list) => {
        list.getEntries().forEach((en) => {
          if (/^(data|blob):/.test(en.name)) return;
          try { const url = new URL(en.name); if (url.origin !== location.origin) { if (/(^|\.)clarity\.ms$|^c\.bing\.com$/.test(url.hostname)) a++; else n++; } } catch (e) {}
        });
        paint();
      }).observe({ type: "resource", buffered: false });
    } catch (e) {}
  }
  function registerSW() {
    const box = $("#swText");
    if (location.protocol === "file:") { box.textContent = "Running from disk"; return; }
    const sw = u.sw();
    if (!sw) { box.textContent = "Works offline while open"; return; }
    sw.register("sw.js").then(
      (reg) => { box.textContent = reg.active || sw.controller ? "Installed for offline use" : "Saving for offline use…"; sw.ready.then(() => { box.textContent = "Installed for offline use"; }); },
      () => { box.textContent = "Works offline while open"; }
    );
  }

  /* ---------- keyboard ---------- */
  document.addEventListener("keydown", (e) => {
    if (document.body.classList.contains("landing")) return;
    const mod = e.ctrlKey || e.metaKey;
    const typing = e.target.closest && e.target.closest("input, textarea, select, [contenteditable]");
    if (DP.keyCapture && DP.keyCapture(e)) return;
    if (mod && e.key.toLowerCase() === "k") { e.preventDefault(); $("#palette").hidden ? app.openPalette() : closePalette(); return; }
    if (e.key === "Escape") { if (!$("#palette").hidden) { closePalette(); return; } closeDrawer(); }
    if (!typing && e.key === "/" && !mod) { e.preventDefault(); if (innerWidth <= 960) openDrawer(); $("#sideFilter").focus(); return; }
    if (mod && e.key === "Enter" && currentApi) { e.preventDefault(); currentApi.run(); u.toast("Done"); return; }
    if (mod && e.shiftKey && e.key.toLowerCase() === "c" && currentApi) { e.preventDefault(); u.copy(currentApi.copy()); return; }
  });

  /* ---------- boot ---------- */
  const boot = function () {
    document.addEventListener("dp:theme", paintThemeBtn);
    const saved = store.get("theme", null);
    if (saved) document.documentElement.dataset.theme = saved;
    paintThemeBtn();
    $("#themeBtn").addEventListener("click", toggleTheme);
    try { matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { paintThemeBtn(); document.dispatchEvent(new CustomEvent("dp:theme")); }); } catch (e) {}

    $("#sideFilter").addEventListener("input", renderNav);
    $("#sideFilter").addEventListener("keydown", (e) => {
      if (e.key === "Enter") { const f = $("#nav .nav-item"); if (f) app.open(f.dataset.id); }
      if (e.key === "Escape") { e.target.value = ""; renderNav(); e.target.blur(); }
    });
    $("#menuBtn").addEventListener("click", openDrawer);
    $("#scrim").addEventListener("click", closeDrawer);
    $("#paletteBtn").addEventListener("click", app.openPalette);
    $("#palette").addEventListener("click", (e) => {
      if (e.target.id === "palette") return closePalette();
      const b = e.target.closest("[data-pi]");
      if (b) { const it = pItems[+b.dataset.pi]; closePalette(); it.run(); }
    });
    $("#paletteInput").addEventListener("input", () => { pSel = 0; renderPalette(); });
    $("#paletteInput").addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); pSel = Math.min(pItems.length - 1, pSel + 1); renderPalette(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); pSel = Math.max(0, pSel - 1); renderPalette(); }
      else if (e.key === "Enter") { e.preventDefault(); const it = pItems[pSel]; if (it) { closePalette(); it.run(); } }
      else if (e.key === "Escape") closePalette();
    });
    $$("[data-kbd-mod]").forEach((k) => (k.textContent = k.dataset.kbdMod.replace("MOD", u.MOD)));
    addEventListener("online", paintNet); addEventListener("offline", paintNet); paintNet();
    watchRequests(); registerSW();

    const h = (location.hash || "").replace(/^#/, "");
    const start = h || "home";
    if (DP.byId(start)) app.open(start);
    else if (/^c-/.test(start) && DP.catById(start.slice(2))) app.home(start.slice(2));
    else app.home();
    document.documentElement.classList.add("ready");
  };
  DP.appBoot = boot;
})();
