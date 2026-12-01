/* Semver range checker: which versions match ^, ~, x and hyphen ranges, explained */
(function () {
  const u = DP.u, $ = u.$;
  const RE = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;
  const parse = (s) => { const m = RE.exec(s.trim()); return m ? { major: +m[1], minor: +m[2], patch: +m[3], pre: m[4] ? m[4].split(".") : [], raw: s.trim() } : null; };
  function cmp(a, b) {
    for (const k of ["major", "minor", "patch"]) if (a[k] !== b[k]) return a[k] > b[k] ? 1 : -1;
    if (!a.pre.length && !b.pre.length) return 0; if (!a.pre.length) return 1; if (!b.pre.length) return -1;
    for (let i = 0; i < Math.max(a.pre.length, b.pre.length); i++) {
      const x = a.pre[i], y = b.pre[i]; if (x === undefined) return -1; if (y === undefined) return 1;
      const nx = /^\d+$/.test(x), ny = /^\d+$/.test(y);
      if (nx && ny && +x !== +y) return +x > +y ? 1 : -1; if (nx !== ny) return nx ? -1 : 1; if (x !== y) return x > y ? 1 : -1;
    }
    return 0;
  }
  const V = (M, m, p, pre) => ({ major: M, minor: m, patch: p, pre: pre || [] });
  const show = (v) => `${v.major}.${v.minor}.${v.patch}${v.pre.length ? "-" + v.pre.join(".") : ""}`;
  function partial(s) { const m = /^v?(\d+|[xX*])(?:\.(\d+|[xX*]))?(?:\.(\d+|[xX*]))?(?:-([0-9A-Za-z.-]+))?$/.exec(s); if (!m) return null; const w = (x) => (x == null || /[xX*]/.test(x) ? null : +x); return { M: w(m[1]), m: w(m[2]), p: w(m[3]), pre: m[4] ? m[4].split(".") : [] }; }
  function desugar(tok) {
    let m;
    if ((m = /^(\^|~)(.+)$/.exec(tok))) {
      const p = partial(m[2]); if (!p || p.M == null) return [];
      const lo = V(p.M, p.m || 0, p.p || 0, p.pre);
      let hi;
      if (m[1] === "~") hi = p.m == null ? V(p.M + 1, 0, 0) : V(p.M, p.m + 1, 0);
      else hi = p.M > 0 || p.m == null ? V(p.M + 1, 0, 0) : p.m > 0 || p.p == null ? V(0, p.m + 1, 0) : V(0, 0, p.p + 1);
      return [[">=", lo], ["<", hi, true]];
    }
    if ((m = /^(>=|<=|>|<|=)?(.+)$/.exec(tok))) {
      const op = m[1] || "=", p = partial(m[2]); if (!p) return null;
      if (p.M == null) return [];
      if (p.m == null || p.p == null) {
        const lo = V(p.M, p.m || 0, 0), hi = p.m == null ? V(p.M + 1, 0, 0) : V(p.M, p.m + 1, 0);
        if (op === "=") return [[">=", lo], ["<", hi, true]];
        if (op === ">") return [[">=", hi]]; if (op === "<=") return [["<", hi, true]]; if (op === ">=") return [[">=", lo]]; return [["<", lo, true]];
      }
      return [[op, V(p.M, p.m, p.p, p.pre)]];
    }
    return null;
  }
  function parseRange(r) {
    return r.split("||").map((set) => {
      set = set.trim().replace(/\s*(>=|<=|>|<|=|\^|~)\s*/g, " $1").trim();
      const hy = /^(\S+)\s+-\s+(\S+)$/.exec(set);
      if (hy) { const a = partial(hy[1]), b = partial(hy[2]); if (!a || !b) throw new Error("Bad hyphen range"); return [[">=", V(a.M || 0, a.m || 0, a.p || 0)], b.p == null ? ["<", b.m == null ? V(b.M + 1, 0, 0) : V(b.M, b.m + 1, 0), true] : ["<=", V(b.M, b.m, b.p)]]; }
      const out = [];
      set.split(/\s+/).filter(Boolean).forEach((t) => { const d = desugar(t); if (d === null) throw new Error(`“${t}” is not a valid comparator`); out.push(...d); });
      return out;
    });
  }
  function test(v, sets) {
    return sets.some((cs) => cs.every(([op, c]) => { const r = cmp(v, c); return op === ">=" ? r >= 0 : op === ">" ? r > 0 : op === "<=" ? r <= 0 : op === "<" ? r < 0 : r === 0; })
      && (!v.pre.length || cs.some(([, c]) => c.pre.length && c.major === v.major && c.minor === v.minor && c.patch === v.patch)));
  }
  const words = (sets) => sets.map((cs) => cs.length ? cs.map(([op, c]) => ({ ">=": "at least", ">": "above", "<=": "at most", "<": "below", "=": "exactly" }[op] + " " + show(c))).join(" and ") : "any version").join(", or ");
  DP.register({
    id: "semver", cat: "network", icon: "semver", name: "Semver Checker", short: "semantic versions",
    desc: "Check which versions match an npm style range like ^1.2.0 or ~2.3, explained in plain words.",
    keywords: "semver version range npm caret tilde package json dependency",
    explain: "<p>Semantic versions look like <code>MAJOR.MINOR.PATCH</code>. A major bump can break your code, a minor bump adds features, a patch only fixes bugs.</p><p>In <code>package.json</code>, <code>^1.2.0</code> accepts any 1.x from 1.2.0 up, and <code>~1.2.0</code> only accepts 1.2.x patches. Paste a range and a list of versions to see exactly which ones would install. Pre-release versions like <code>2.0.0-beta.1</code> only match when the range mentions a pre-release on the same version.</p>",
    example: null,
    mount(body) {
      const o = Object.assign({ range: "^1.4.0", list: "1.3.9\n1.4.0\n1.4.7\n1.9.2\n2.0.0-beta.1\n2.0.0\n0.9.0" }, u.store.get("opt.semver", {}));
      body.innerHTML = `
        <div class="panes two">
          <div class="pane"><div class="pane-head"><h2>Range</h2></div>
            <input class="input mono lg flush" id="svR" spellcheck="false" autocomplete="off" value="${u.attr(o.range)}" aria-label="Range" placeholder="^1.4.0, ~2.3, >=1.0.0 <2.0.0, 1.x || 2.x">
            <div class="chips pad">${["^1.4.0", "~1.4.0", "1.x", ">=1.4.0 <1.9.0", "1.2.0 - 1.9.x", "^0.2.3", "*"].map((r) => `<button type="button" class="chip-btn" data-r="${u.attr(r)}"><b class="mono">${u.esc(r)}</b></button>`).join("")}</div>
            <div data-means></div>
            <div class="pane-head sub"><h2>Versions to check</h2></div>
            <textarea class="code short" id="svL" spellcheck="false" aria-label="Versions">${u.esc(o.list)}</textarea></div>
          <div class="pane"><div class="pane-head"><h2>Results</h2><span data-best class="pills"></span></div><div data-rows></div></div>
        </div>`;
      let best = "";
      function run() {
        o.range = $("#svR", body).value; o.list = $("#svL", body).value; u.store.set("opt.semver", o);
        const rows = $("[data-rows]", body), means = $("[data-means]", body);
        let sets;
        try { sets = parseRange(o.range || "*"); } catch (e) { means.innerHTML = DP.ui.msg({ t: "bad", text: e.message + "." }); rows.innerHTML = ""; return; }
        means.innerHTML = DP.ui.msg({ t: "info", html: `<b>Means:</b> ${u.esc(words(sets))}.` });
        const vs = o.list.split(/[\s,]+/).filter(Boolean);
        const parsed = vs.map((s) => [s, parse(s)]);
        const ok = parsed.filter(([, p]) => p && test(p, sets)).map(([, p]) => p).sort(cmp);
        best = ok.length ? show(ok[ok.length - 1]) : "";
        $("[data-best]", body).innerHTML = best ? `<span class="pill ok">npm would pick ${best}</span>` : `<span class="pill warn">Nothing matches</span>`;
        rows.innerHTML = `<div class="rows">${parsed.map(([s, p]) => `<div class="row ${p && test(p, sets) ? "match" : ""}"><span class="lbl mono">${u.esc(s)}</span><span class="val plain">${!p ? '<span class="pill neutral sm">not a version</span>' : test(p, sets) ? `<span class="pill ok sm">${DP.icon("check")}matches</span>` : `<span class="pill bad sm">${DP.icon("x")}no</span>`}${p && p.pre.length ? ' <span class="dim">pre-release</span>' : ""}</span></div>`).join("")}</div>`;
      }
      $("#svR", body).addEventListener("input", run); $("#svL", body).addEventListener("input", run);
      u.$$("[data-r]", body).forEach((b) => b.addEventListener("click", () => { $("#svR", body).value = b.dataset.r; run(); }));
      run();
      return { run, copy: () => best, get: () => "", set: (v) => { if (v && typeof v === "string") $("#svR", body).value = v; run(); }, focus: () => $("#svR", body).focus(), clear: run };
    }
  });
})();
