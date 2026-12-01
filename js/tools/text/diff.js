/* Diff checker: line diff with word level highlights and a unified diff export */
(function () {
  const u = DP.u, $ = u.$;
  const EX = { a: "server:\n  port: 8080\n  host: 0.0.0.0\ndatabase:\n  url: postgres://db.internal:5432/orders\n  pool: 10\n  timeout: 30s\nlogging:\n  level: info\nfeatures:\n  newCheckout: false", b: "server:\n  port: 8443\n  host: 0.0.0.0\n  tls: true\ndatabase:\n  url: postgres://db.internal:5432/orders\n  pool: 25\n  timeout: 30s\nlogging:\n  level: debug\nfeatures:\n  newCheckout: true" };
  DP.register({
    id: "diff", cat: "text", icon: "diff", name: "Diff Checker", short: "a diff",
    desc: "Compare two versions of code, config or text and see exactly which lines and words changed.",
    keywords: "diff compare difference text code changes merge patch",
    explain: "<p>A diff shows what changed between two versions. Red lines were removed, green lines were added, and the exact changed words are highlighted inside each line.</p><p>Compare two config files, see what a teammate changed in a query, or spot why two API responses differ. It runs offline, so it is safe for private code. Copy the result as a unified diff for a code review.</p>",
    example: JSON.stringify(EX),
    mount(body, api) {
      body.innerHTML = `
        <div class="toolbar">
          <div class="seg" role="group" aria-label="View" data-view><button type="button" data-v="unified" aria-pressed="true">Unified</button><button type="button" data-v="split" aria-pressed="false">Side by side</button></div>
          <label class="check"><input type="checkbox" id="dfWs"> Ignore spacing</label>
          <label class="check"><input type="checkbox" id="dfCase"> Ignore case</label>
          <label class="check"><input type="checkbox" id="dfOnly"> Only changed lines</label>
          <button class="btn sm" type="button" id="dfSwap">${DP.icon("swap")}Swap sides</button>
        </div>
        <div class="panes two">
          <div class="pane" data-pa><div class="pane-head"><h2>Original</h2><span class="meta" data-ma></span><span class="grow"></span><span class="drop-hint">${DP.icon("upload")}Drop a file</span></div><textarea class="code mid" id="dfA" spellcheck="false" placeholder="Paste the old version"></textarea></div>
          <div class="pane" data-pb><div class="pane-head"><h2>Changed</h2><span class="meta" data-mb></span><span class="grow"></span><span class="drop-hint">${DP.icon("upload")}Drop a file</span></div><textarea class="code mid" id="dfB" spellcheck="false" placeholder="Paste the new version"></textarea></div>
        </div>
        <div class="pane"><div class="pane-head"><h2>Differences</h2><span data-stats class="pills"></span><span class="grow"></span><span data-copy></span></div><div class="diff" data-out></div></div>`;
      const A = $("#dfA", body), B = $("#dfB", body);
      let unified = "", view = "unified";
      $("[data-copy]", body).appendChild(u.copyBtn(() => unified, "Copy as unified diff"));
      DP.ui.droppable($("[data-pa]", body), (f) => DP.ui.readFile(f, "text", (v) => { A.value = v; run(); save(); }));
      DP.ui.droppable($("[data-pb]", body), (f) => DP.ui.readFile(f, "text", (v) => { B.value = v; run(); save(); }));
      function wordDiff(a, b) {
        const ta = a.split(/(\s+|[^\w\s])/).filter((x) => x !== ""), tb = b.split(/(\s+|[^\w\s])/).filter((x) => x !== "");
        const ops = u.lcsOps(ta, tb, (x, y) => x === y);
        if (!ops) return [u.esc(a), u.esc(b)];
        let L = "", R = "";
        ops.forEach(([o, x, y]) => { if (o === "=") { L += u.esc(x); R += u.esc(y); } else if (o === "-") L += `<del>${u.esc(x)}</del>`; else R += `<ins>${u.esc(y)}</ins>`; });
        return [L, R];
      }
      function run() {
        const ws = $("#dfWs", body).checked, ic = $("#dfCase", body).checked, only = $("#dfOnly", body).checked;
        const norm = (s) => { if (ws) s = s.trim().replace(/\s+/g, " "); if (ic) s = s.toLowerCase(); return s; };
        const a = A.value.split("\n"), b = B.value.split("\n"), out = $("[data-out]", body), stats = $("[data-stats]", body);
        $("[data-ma]", body).textContent = A.value ? a.length + " lines" : ""; $("[data-mb]", body).textContent = B.value ? b.length + " lines" : "";
        if (!A.value && !B.value) { out.innerHTML = '<div class="empty">Paste two versions above to compare them.</div>'; stats.innerHTML = ""; unified = ""; return; }
        const ops = u.lcsOps(a, b, (x, y) => norm(x) === norm(y));
        if (!ops) { out.innerHTML = '<div class="empty">These texts are too large to compare here. Try under about 2,000 lines each.</div>'; return; }
        let add = 0, del = 0; const rows = [], uni = ["--- original", "+++ changed"];
        for (let k = 0; k < ops.length; k++) {
          const o = ops[k];
          if (o[0] === "=") { rows.push({ t: "", a: o[3] + 1, b: o[4] + 1, L: u.esc(o[1]), R: u.esc(o[2]) }); uni.push(" " + o[1]); continue; }
          const dels = [], adds = [];
          while (k < ops.length && ops[k][0] === "-") dels.push(ops[k++]);
          while (k < ops.length && ops[k][0] === "+") adds.push(ops[k++]);
          k--;
          const n = Math.max(dels.length, adds.length);
          for (let i = 0; i < n; i++) {
            const d = dels[i], ad = adds[i];
            const [L, R] = d && ad ? wordDiff(d[1], ad[2]) : [d ? u.esc(d[1]) : "", ad ? u.esc(ad[2]) : ""];
            rows.push({ t: "chg", a: d ? d[3] + 1 : "", b: ad ? ad[4] + 1 : "", L, R, hasL: !!d, hasR: !!ad });
          }
          dels.forEach((d) => { uni.push("-" + d[1]); del++; });
          adds.forEach((d) => { uni.push("+" + d[2]); add++; });
        }
        unified = uni.join("\n");
        stats.innerHTML = add + del === 0 ? `<span class="pill ok">${DP.icon("check")}Identical</span>` : `<span class="pill ok">+${add} added</span><span class="pill bad">−${del} removed</span>`;
        const keep = (i) => !only || rows[i].t || rows.slice(Math.max(0, i - 2), i + 3).some((x) => x.t);
        let html = "";
        if (view === "split") {
          html = `<table class="split"><tbody>${rows.map((r, i) => keep(i) ? `<tr class="${r.t}"><td class="ln">${r.a}</td><td class="${r.t && r.hasL ? "del" : r.t ? "blank" : ""}">${r.L || " "}</td><td class="ln">${r.b}</td><td class="${r.t && r.hasR ? "add" : r.t ? "blank" : ""}">${r.R || " "}</td></tr>` : "").join("")}</tbody></table>`;
        } else {
          html = `<table><tbody>${rows.map((r, i) => {
            if (!keep(i)) return "";
            if (!r.t) return `<tr><td class="ln">${r.a}</td><td class="ln">${r.b}</td><td class="sg"> </td><td>${r.L || " "}</td></tr>`;
            return (r.hasL ? `<tr class="del"><td class="ln">${r.a}</td><td class="ln"></td><td class="sg">−</td><td>${r.L || " "}</td></tr>` : "") + (r.hasR ? `<tr class="add"><td class="ln"></td><td class="ln">${r.b}</td><td class="sg">+</td><td>${r.R || " "}</td></tr>` : "");
          }).join("")}</tbody></table>`;
        }
        out.innerHTML = html;
      }
      const save = () => api.remember(JSON.stringify({ a: A.value, b: B.value }));
      u.$$("[data-view] button", body).forEach((b) => b.addEventListener("click", () => { view = b.dataset.v; u.$$("[data-view] button", body).forEach((x) => x.setAttribute("aria-pressed", x === b)); run(); }));
      ["#dfWs", "#dfCase", "#dfOnly"].forEach((s) => $(s, body).addEventListener("change", run));
      $("#dfSwap", body).addEventListener("click", () => { const t = A.value; A.value = B.value; B.value = t; run(); save(); });
      [A, B].forEach((x) => x.addEventListener("input", () => { run(); save(); }));
      function set(v) {
        let o = v;
        if (typeof v === "string") { try { const j = JSON.parse(v); if (j && "a" in j) o = j; } catch (e) {} }
        if (typeof o === "string") { if (!A.value) A.value = o; else B.value = o; } else if (o) { A.value = o.a || ""; B.value = o.b || ""; } else { A.value = B.value = ""; }
        run();
      }
      return { run, set, copy: () => unified, blank: '{"a":"","b":""}', get: () => JSON.stringify({ a: A.value, b: B.value }), focus: () => A.focus(), clear: () => set({ a: "", b: "" }), label: (v) => { try { const j = JSON.parse(v); return (j.a.split("\n")[0] || "empty") + "  vs  " + (j.b.split("\n")[0] || "empty"); } catch (e) { return v; } } };
    }
  });
})();
