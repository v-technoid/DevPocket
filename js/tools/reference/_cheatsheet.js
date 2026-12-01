/* Shared renderer for searchable command cheat sheets.
   A sheet is { sections: [[title, [[command, what it does], ...]], ...] }.
   Placeholders like <branch> are highlighted so you know what to replace. */
(function () {
  const u = DP.u, $ = u.$;
  DP.cheatsheet = function (def) {
    DP.register({
      id: def.id, cat: "reference", icon: def.icon, name: def.name, short: def.short, desc: def.desc, keywords: def.keywords, explain: def.explain, example: "",
      detect: def.detect,
      mount(body, api) {
        const total = def.sections.reduce((s, [, list]) => s + list.length, 0);
        body.innerHTML = `
          <div class="toolbar">
            <label class="mini-search wide" for="cs-${def.id}">${DP.icon("search")}<input id="cs-${def.id}" type="search" placeholder="Search ${total} commands, like ${u.attr(def.hint)}" autocomplete="off"></label>
          </div>
          <div class="chips" data-secs><button type="button" class="chip-btn" data-s="" aria-pressed="true">All</button>${def.sections.map(([t], i) => `<button type="button" class="chip-btn" data-s="${i}" aria-pressed="false">${u.esc(t)}</button>`).join("")}</div>
          <div class="cheat" data-list></div>`;
        const q = $("#cs-" + def.id, body);
        let sec = "", first = "";
        const hl = (cmd) => u.esc(cmd).replace(/&lt;([\w .\-/]+)&gt;/g, '<span class="ph-arg">&lt;$1&gt;</span>');
        function run() {
          const s = q.value.trim().toLowerCase();
          let html = "", count = 0; first = "";
          def.sections.forEach(([title, list], i) => {
            if (sec !== "" && +sec !== i) return;
            const items = list.filter(([c, d]) => !s || (c + " " + d + " " + title).toLowerCase().includes(s));
            if (!items.length) return;
            count += items.length; if (!first) first = items[0][0];
            html += `<section class="cheat-sec"><h3>${u.esc(title)}<span class="count">${items.length}</span></h3>${items.map(([c, d]) => `<div class="cheat-row"><code class="cmd">${hl(c)}</code><span class="what">${u.esc(d)}</span><button type="button" class="copy" data-cmd="${u.attr(c)}" aria-label="Copy command" title="Copy">${DP.icon("copy")}</button></div>`).join("")}</section>`;
          });
          $("[data-list]", body).innerHTML = html || `<div class="empty">Nothing matches “${u.esc(s)}”.</div>`;
          u.$$("[data-cmd]", body).forEach((b) => b.addEventListener("click", () => u.copy(b.dataset.cmd, b)));
        }
        q.addEventListener("input", () => { run(); if (q.value.trim().length > 2) api.remember(q.value); });
        u.$$("[data-s]", body).forEach((b) => b.addEventListener("click", () => { sec = b.dataset.s; u.$$("[data-s]", body).forEach((x) => x.setAttribute("aria-pressed", x === b)); run(); }));
        return { run, copy: () => first, get: () => q.value, set: (v) => { q.value = v == null ? "" : String(v); run(); }, focus: () => q.focus(), clear: () => { q.value = ""; run(); } };
      }
    });
  };
})();
