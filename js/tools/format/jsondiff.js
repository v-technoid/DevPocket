/* JSON Compare: structural differences between two JSON documents, ignoring key order */
(function () {
  const u = DP.u, $ = u.$;
  const A = { id: 4821, name: "Priya Raman", plan: "pro", limits: { projects: 10, seats: 5 }, tags: ["admin", "billing"], trial: true };
  const B = { name: "Priya Raman", id: 4821, plan: "team", limits: { projects: 25, seats: 5, storageGb: 100 }, tags: ["admin", "billing", "owner"], verified: true };
  const t = (v) => (v === null ? "null" : Array.isArray(v) ? "array" : typeof v);
  function diff(a, b, path, out, o) {
    if (t(a) !== t(b)) { out.push(["changed", path, a, b]); return; }
    if (t(a) === "object") {
      new Set(Object.keys(a).concat(Object.keys(b))).forEach((k) => {
        const p = /^[A-Za-z_$][\w$]*$/.test(k) ? `${path}.${k}` : `${path}[${JSON.stringify(k)}]`;
        if (!(k in b)) out.push(["removed", p, a[k]]); else if (!(k in a)) out.push(["added", p, undefined, b[k]]); else diff(a[k], b[k], p, out, o);
      });
      return;
    }
    if (t(a) === "array") {
      if (o.unordered) {
        const ka = a.map((x) => JSON.stringify(x)), kb = b.map((x) => JSON.stringify(x));
        ka.forEach((k, i) => { if (!kb.includes(k)) out.push(["removed", `${path}[${i}]`, a[i]]); });
        kb.forEach((k, i) => { if (!ka.includes(k)) out.push(["added", `${path}[${i}]`, undefined, b[i]]); });
        return;
      }
      for (let i = 0; i < Math.max(a.length, b.length); i++) { if (i >= b.length) out.push(["removed", `${path}[${i}]`, a[i]]); else if (i >= a.length) out.push(["added", `${path}[${i}]`, undefined, b[i]]); else diff(a[i], b[i], `${path}[${i}]`, out, o); }
      return;
    }
    const same = o.loose && typeof a === "string" && typeof b === "string" ? a.trim().toLowerCase() === b.trim().toLowerCase() : a === b;
    if (!same) out.push(["changed", path, a, b]);
  }
  const show = (v) => (v === undefined ? "" : u.esc(JSON.stringify(v).slice(0, 140)));
  DP.register({
    id: "json-diff", cat: "format", icon: "jsondiff", name: "JSON Compare", short: "JSON comparison",
    desc: "Compare two JSON documents by meaning, not by text. Key order is ignored and every change gets its path.",
    keywords: "json diff compare difference api response changed added removed",
    explain: "<p>A text diff of two JSON responses is noisy: reordered keys and different indentation look like changes. This compares the data itself.</p><p>Each difference is listed as added, removed or changed, with its exact path like <code>$.limits.projects</code>. Turn on <b>Ignore array order</b> when lists like tags can come back in any order.</p>",
    example: null,
    mount(body, api) {
      body.innerHTML = `
        <div class="toolbar"><label class="check"><input type="checkbox" id="jdU"> Ignore array order</label><label class="check"><input type="checkbox" id="jdL"> Ignore case and spaces in strings</label><button class="btn sm" type="button" id="jdSwap">${DP.icon("swap")}Swap sides</button></div>
        <div class="panes two">
          <div class="pane"><div class="pane-head"><h2>Before</h2></div><textarea class="code mid" id="jdA" spellcheck="false" placeholder="Paste the first JSON"></textarea></div>
          <div class="pane"><div class="pane-head"><h2>After</h2></div><textarea class="code mid" id="jdB" spellcheck="false" placeholder="Paste the second JSON"></textarea></div>
        </div>
        <div class="pane"><div class="pane-head"><h2>Differences</h2><span class="grow"></span><span data-pills class="pills"></span></div><div data-out></div></div>`;
      const EA = $("#jdA", body), EB = $("#jdB", body);
      let report = "";
      function run() {
        const out = $("[data-out]", body), pills = $("[data-pills]", body);
        let a, b;
        try { a = JSON.parse(EA.value); } catch (e) { out.innerHTML = DP.ui.msg({ t: "bad", text: "Before is not valid JSON." }); pills.innerHTML = ""; return; }
        try { b = JSON.parse(EB.value); } catch (e) { out.innerHTML = DP.ui.msg({ t: "bad", text: "After is not valid JSON." }); pills.innerHTML = ""; return; }
        const res = []; diff(a, b, "$", res, { unordered: $("#jdU", body).checked, loose: $("#jdL", body).checked });
        const c = (k) => res.filter((r) => r[0] === k).length;
        pills.innerHTML = res.length ? `<span class="pill ok">+${c("added")} added</span><span class="pill bad">−${c("removed")} removed</span><span class="pill warn">${c("changed")} changed</span>` : `<span class="pill ok">${DP.icon("check")}Same data</span>`;
        report = res.map((r) => `${r[0].toUpperCase()} ${r[1]}${r[0] === "changed" ? `: ${JSON.stringify(r[2])} → ${JSON.stringify(r[3])}` : r[0] === "added" ? ": " + JSON.stringify(r[3]) : ": " + JSON.stringify(r[2])}`).join("\n");
        out.innerHTML = res.length ? `<div class="table-wrap"><table class="t"><thead><tr><th>Change</th><th>Path</th><th>Before</th><th>After</th></tr></thead><tbody>${res.map((r) => `<tr><td><span class="pill sm ${r[0] === "added" ? "ok" : r[0] === "removed" ? "bad" : "warn"}">${r[0]}</span></td><td>${u.esc(r[1])}</td><td>${show(r[2])}</td><td>${show(r[3])}</td></tr>`).join("")}</tbody></table></div>` : DP.ui.msg({ t: "ok", text: "Both documents hold the same data." });
      }
      const save = () => api.remember(JSON.stringify({ a: EA.value, b: EB.value }));
      [EA, EB].forEach((x) => x.addEventListener("input", () => { run(); save(); }));
      ["#jdU", "#jdL"].forEach((s) => $(s, body).addEventListener("change", run));
      $("#jdSwap", body).addEventListener("click", () => { const x = EA.value; EA.value = EB.value; EB.value = x; run(); save(); });
      const set = (v) => { let o = null; try { o = typeof v === "string" ? JSON.parse(v) : v; } catch (e) {} if (o && "a" in o && typeof o.a === "string") { EA.value = o.a; EB.value = o.b; } else { EA.value = JSON.stringify(A, null, 2); EB.value = JSON.stringify(B, null, 2); } run(); };
      return { run, set, copy: () => report, get: () => JSON.stringify({ a: EA.value, b: EB.value }), blank: '{"a":"","b":""}', focus: () => EA.focus(), clear: () => { EA.value = EB.value = ""; run(); }, label: () => "Two JSON documents" };
    }
  });
})();
