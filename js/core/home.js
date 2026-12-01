/* Toolbox home view (#home): smart paste, category tabs and the tool grid.
   Category pages (#c-format and so on) reuse the grid with a compact header.
   The hero, demo and FAQ live in the landing view (js/core/landing.js). */
(function () {
  "use strict";
  const u = DP.u, $ = u.$, $$ = u.$$, esc = u.esc;
  const home = (DP.home = {});

  const card = (t) => `<button class="tcard" type="button" data-id="${t.id}" data-cat="${t.cat}"><span class="ti lg">${DP.icon(t.icon)}</span><span class="tc-words"><b>${esc(t.name)}</b><span>${esc(t.desc)}</span></span>${DP.icon("arrow-right", "tc-go")}</button>`;
  function tabs(active) {
    return `<div class="tabs" role="tablist" aria-label="Categories">
      <button class="tab" type="button" role="tab" data-tab="" aria-selected="${!active}">${DP.icon("grid")}<span>All</span><span class="count">${DP.tools.length}</span></button>
      ${DP.cats.map((c) => `<button class="tab" type="button" role="tab" data-tab="${c.id}" data-cat="${c.id}" aria-selected="${active === c.id}">${DP.icon(c.icon)}<span>${esc(c.name)}</span><span class="count">${DP.toolsIn(c.id).length}</span></button>`).join("")}
    </div>`;
  }
  function grid(active, q) {
    q = (q || "").trim().toLowerCase();
    const match = (t) => !q || (t.name + " " + t.desc + " " + t.keywords).toLowerCase().includes(q);
    const cats = active ? [DP.catById(active)] : DP.cats;
    let html = "";
    cats.forEach((c) => {
      const list = DP.toolsIn(c.id).filter(match);
      if (!list.length) return;
      html += `<section class="cat-block" data-cat="${c.id}"><div class="cat-h"><span class="ci">${DP.icon(c.icon)}</span><h2>${esc(c.name)}</h2><span class="dim">${esc(c.blurb)}</span><span class="count">${list.length}</span></div><div class="grid-tools">${list.map(card).join("")}</div></section>`;
    });
    return html || `<div class="empty pad">No tool matches “${esc(q)}”. Try a shorter word.</div>`;
  }
  function smart(root) {
    const si = $("#smartIn", root), so = $("#smartOut", root);
    function show() {
      const v = si.value;
      if (!v.trim()) { so.innerHTML = `<div class="detect-none">${DP.icon("paste")}Paste a token, timestamp, colour, URL, cron line, cURL command or JSON. Suggestions appear here.</div>`; return; }
      const hits = DP.detect(v).slice(0, 4);
      so.innerHTML = hits.length ? hits.map((h, i) => { const t = DP.byId(h.id); return `<button class="detect-row${i === 0 ? " best" : ""}" type="button" data-hit="${i}" data-cat="${t.cat}"><span class="ti">${DP.icon(t.icon)}</span><span class="why"><b>${esc(h.why)}</b><small>${esc(h.sub || t.desc)}</small></span><span class="go">${esc(t.name)} ${DP.icon("arrow-right")}</span></button>`; }).join("")
        : `<div class="detect-none">${DP.icon("help")}I can't tell what this is yet. Try the Word Counter, Case Converter or Hash Generator.</div>`;
      $$("[data-hit]", so).forEach((b) => b.addEventListener("click", () => DP.app.openHit(hits[+b.dataset.hit])));
    }
    si.value = u.store.get("smartDraft", "");
    si.addEventListener("input", () => { show(); u.store.set("smartDraft", si.value); });
    si.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { const h = DP.detect(si.value)[0]; if (h) { e.preventDefault(); DP.app.openHit(h); } } });
    show();
  }

  home.render = function (view, opts) {
    const cat = opts.cat, c = cat && DP.catById(cat);
    const pins = DP.app.pins().map(DP.byId).filter(Boolean);
    view.innerHTML = c
      ? `<div class="home">
          <header class="cat-page" data-cat="${c.id}"><span class="ti xl">${DP.icon(c.icon)}</span><div><div class="eyebrow-s">Category</div><h1>${esc(c.name)}</h1><p>${esc(c.blurb)}. ${DP.toolsIn(c.id).length} tools, all running inside this tab.</p></div></header>
          <div class="browse">${tabs(cat)}<div class="tools-area">${grid(cat)}</div></div></div>`
      : `<div class="home">
          <header class="app-head">
            <div class="app-head-words">
              <h1>${DP.tools.length} tools, ready when you are</h1>
              <p>Paste anything below and DevPocket opens the right tool, or browse by category. Everything runs in this tab, online or off.</p>
            </div>
            <a class="btn" href="${u.landingHref}" target="_self">${DP.icon("help")}What is DevPocket?</a>
          </header>
          <section class="pane smart-pane app-smart" aria-label="Smart paste">
            <div class="pane-head"><h2>${DP.icon("zap")}Smart paste</h2><span class="grow"></span><span class="meta">${u.MOD} Enter opens the top match</span></div>
            <textarea class="code short" id="smartIn" spellcheck="false" aria-label="Paste anything" placeholder="Paste a JWT, JSON, timestamp, URL, UUID, colour, cron, cURL or Base64"></textarea>
            <div class="detect" id="smartOut"></div>
          </section>
          ${pins.length ? `<section class="browse"><div class="browse-h"><h2>Pinned</h2></div><div class="grid-tools">${pins.map(card).join("")}</div></section>` : ""}
          <section class="browse" aria-label="All tools">
            <div class="browse-h"><h2>Every tool</h2><label class="mini-search">${DP.icon("search")}<input id="gridFilter" type="search" placeholder="Filter tools" autocomplete="off" aria-label="Filter tools"></label></div>
            ${tabs(null)}
            <div class="tools-area">${grid(null)}</div>
          </section>
        </div>`;
    if (!c) smart(view);
    let activeTab = cat || "", query = "";
    const area = $(".tools-area", view);
    $$(".tab", view).forEach((b) => b.addEventListener("click", () => {
      const id = b.dataset.tab;
      if (cat) { DP.app.home(id || null); return; }
      activeTab = id;
      $$(".tab", view).forEach((x) => x.setAttribute("aria-selected", x === b));
      area.innerHTML = grid(activeTab || null, query);
    }));
    const gf = $("#gridFilter", view);
    if (gf) gf.addEventListener("input", () => { query = gf.value; area.innerHTML = grid(activeTab || null, query); });
  };
})();
