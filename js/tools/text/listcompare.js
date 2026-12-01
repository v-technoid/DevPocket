/* List compare: what is only in A, only in B, or in both */
(function () {
  const u = DP.u, $ = u.$;
  DP.register({
    id: "list-compare", cat: "text", icon: "listcompare", name: "List Compare", short: "comparing lists",
    desc: "Compare two lists of emails, IDs or packages and see what is only in one, in both, or in either.",
    keywords: "compare lists difference intersection union set only in a b duplicates",
    explain: "<p>Which users are in the export but not in the database? Which packages did the new lockfile add? Which IDs failed? These are set questions, and a text diff answers them badly because order does not matter.</p><p>Paste one item per line in each box. Commas and tabs also work as separators. Order and duplicates are ignored.</p>",
    example: null,
    mount(body) {
      body.innerHTML = `
        <div class="toolbar"><label class="check"><input type="checkbox" id="lcCase" checked> Ignore case</label><label class="check"><input type="checkbox" id="lcTrim" checked> Trim spaces</label><button class="btn sm" type="button" id="lcSwap">${DP.icon("swap")}Swap</button></div>
        <div class="panes two">
          <div class="pane"><div class="pane-head"><h2>List A</h2><span class="meta" data-ma></span></div><textarea class="code mid" id="lcA" spellcheck="false">priya@acme.dev\narjun@acme.dev\nsara@acme.dev\nmeera@acme.dev\nkarthik@acme.dev</textarea></div>
          <div class="pane"><div class="pane-head"><h2>List B</h2><span class="meta" data-mb></span></div><textarea class="code mid" id="lcB" spellcheck="false">Arjun@acme.dev\nmeera@acme.dev\nzoya@acme.dev\nrohan@acme.dev\npriya@acme.dev</textarea></div>
        </div>
        <div class="set-grid" data-out></div>`;
      const A = $("#lcA", body), B = $("#lcB", body);
      let first = "";
      function run() {
        const ic = $("#lcCase", body).checked, tr = $("#lcTrim", body).checked;
        const list = (s) => { const m = new Map(); s.split(/[\n,\t]/).forEach((x) => { const v = tr ? x.trim() : x; if (!v) return; const k = ic ? v.toLowerCase() : v; if (!m.has(k)) m.set(k, v); }); return m; };
        const a = list(A.value), b = list(B.value);
        $("[data-ma]", body).textContent = a.size + " unique"; $("[data-mb]", body).textContent = b.size + " unique";
        const onlyA = [...a].filter(([k]) => !b.has(k)).map(([, v]) => v), onlyB = [...b].filter(([k]) => !a.has(k)).map(([, v]) => v), both = [...a].filter(([k]) => b.has(k)).map(([, v]) => v), either = [...new Map([...a, ...b]).values()];
        first = onlyA.join("\n");
        const box = $("[data-out]", body); box.innerHTML = "";
        [["Only in A", onlyA, "bad"], ["Only in B", onlyB, "info"], ["In both", both, "ok"], ["In either", either, "neutral"]].forEach(([t, items, cls]) => {
          const el = u.el(`<div class="pane set ${cls}"><div class="pane-head"><h2>${t}</h2><span class="pill ${cls} sm">${items.length}</span><span class="grow"></span></div><pre class="code-out short" tabindex="0">${items.length ? u.esc(items.join("\n")) : '<span class="ph">none</span>'}</pre></div>`);
          u.$(".pane-head", el).appendChild(u.copyBtn(() => items.join("\n"), "Copy " + t));
          box.appendChild(el);
        });
      }
      [A, B].forEach((x) => x.addEventListener("input", run));
      ["#lcCase", "#lcTrim"].forEach((s) => $(s, body).addEventListener("change", run));
      $("#lcSwap", body).addEventListener("click", () => { const t = A.value; A.value = B.value; B.value = t; run(); });
      run();
      return { run, copy: () => first, get: () => "", set: (v) => { if (typeof v === "string" && v) A.value = v; run(); }, focus: () => A.focus(), clear: () => { A.value = B.value = ""; run(); } };
    }
  });
})();
