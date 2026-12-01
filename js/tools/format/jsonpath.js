/* JSONPath tester: query JSON with $.store.book[*].author style paths */
(function () {
  const u = DP.u;
  const SAMPLE = JSON.stringify({ store: { name: "Acme Books", city: "Chennai", books: [{ title: "Ponniyin Selvan", author: "Kalki", price: 450, stock: 12, tags: ["history", "tamil"] }, { title: "The Pragmatic Programmer", author: "Hunt and Thomas", price: 2899, stock: 0, tags: ["software"] }, { title: "Clean Architecture", author: "Robert Martin", price: 1999, stock: 4, tags: ["software", "design"] }], owner: { name: "Priya", email: "priya@acme.dev" } } }, null, 2);

  function tokens(path) {
    const t = []; let i = 0; const p = path.trim();
    if (p[0] !== "$") throw new Error("A JSONPath starts with $");
    i = 1;
    while (i < p.length) {
      if (p.startsWith("..", i)) { i += 2; const m = /^(\*|[\w$-]+)/.exec(p.slice(i)); if (m) { t.push({ deep: true, key: m[1] }); i += m[1].length; } else t.push({ deep: true, key: null }); continue; }
      if (p[i] === ".") { i++; const m = /^(\*|[\w$-]+)/.exec(p.slice(i)); if (!m) throw new Error("Expected a name after the dot"); t.push({ key: m[1] }); i += m[1].length; continue; }
      if (p[i] === "[") {
        const end = p.indexOf("]", p[i + 1] === "?" ? p.indexOf(")", i) : i);
        if (end < 0) throw new Error("A [ is not closed");
        const inner = p.slice(i + 1, end).trim(); i = end + 1;
        let m;
        if (inner === "*") t.push({ key: "*" });
        else if ((m = /^\?\((.*)\)$/.exec(inner))) t.push({ filter: m[1] });
        else if ((m = /^(-?\d*):(-?\d*)$/.exec(inner))) t.push({ slice: [m[1] === "" ? null : +m[1], m[2] === "" ? null : +m[2]] });
        else if (/^-?\d+(\s*,\s*-?\d+)*$/.test(inner)) t.push({ idx: inner.split(",").map((x) => +x.trim()) });
        else t.push({ keys: inner.split(",").map((x) => x.trim().replace(/^['"]|['"]$/g, "")) });
        continue;
      }
      throw new Error(`Unexpected “${p[i]}” at position ${i}`);
    }
    return t;
  }
  function filterFn(expr) {
    const m = /^@\.?([\w.$-]*)\s*(==|!=|>=|<=|>|<|=~)?\s*(.*)$/.exec(expr.trim());
    if (!m) throw new Error("Filters look like ?(@.price < 1000)");
    const [, path, op, rawV] = m;
    let v = rawV.trim();
    if (op === "=~") { const r = /^\/(.*)\/([a-z]*)$/.exec(v); v = r ? new RegExp(r[1], r[2]) : new RegExp(v); }
    else if (/^['"].*['"]$/.test(v)) v = v.slice(1, -1); else if (v === "true" || v === "false") v = v === "true"; else if (v === "null") v = null; else if (v !== "" && !isNaN(+v)) v = +v;
    const get = (o) => path.split(".").filter(Boolean).reduce((a, k) => (a == null ? undefined : a[k]), o);
    return (o) => { const x = get(o); if (!op) return x !== undefined && x !== null && x !== false; switch (op) { case "==": return x === v; case "!=": return x !== v; case ">": return x > v; case "<": return x < v; case ">=": return x >= v; case "<=": return x <= v; case "=~": return typeof x === "string" && v.test(x); } };
  }
  function run(data, path) {
    let cur = [{ v: data, p: "$" }];
    const kids = (n) => (Array.isArray(n.v) ? n.v.map((v, i) => ({ v, p: `${n.p}[${i}]` })) : n.v && typeof n.v === "object" ? Object.keys(n.v).map((k) => ({ v: n.v[k], p: `${n.p}.${k}` })) : []);
    const all = (n) => [n].concat(...kids(n).map(all));
    tokens(path).forEach((t) => {
      const next = [];
      cur.forEach((n) => {
        if (t.deep) { all(n).forEach((d) => { if (t.key === "*" || t.key == null) next.push(...kids(d)); else if (d.v && typeof d.v === "object" && !Array.isArray(d.v) && t.key in d.v) next.push({ v: d.v[t.key], p: `${d.p}.${t.key}` }); }); return; }
        if (t.key === "*") { next.push(...kids(n)); return; }
        if (t.key != null) { if (n.v && typeof n.v === "object" && t.key in n.v) next.push({ v: n.v[t.key], p: Array.isArray(n.v) ? `${n.p}[${t.key}]` : `${n.p}.${t.key}` }); return; }
        if (t.keys) { t.keys.forEach((k) => { if (n.v && typeof n.v === "object" && k in n.v) next.push({ v: n.v[k], p: `${n.p}['${k}']` }); }); return; }
        if (!Array.isArray(n.v)) { if (t.filter && n.v && typeof n.v === "object") { const f = filterFn(t.filter); Object.keys(n.v).forEach((k) => { if (f(n.v[k])) next.push({ v: n.v[k], p: `${n.p}.${k}` }); }); } return; }
        const L = n.v.length;
        if (t.idx) t.idx.forEach((i) => { const j = i < 0 ? L + i : i; if (j >= 0 && j < L) next.push({ v: n.v[j], p: `${n.p}[${j}]` }); });
        else if (t.slice) { let [a, b] = t.slice; a = a == null ? 0 : a < 0 ? L + a : a; b = b == null ? L : b < 0 ? L + b : b; for (let j = Math.max(0, a); j < Math.min(L, b); j++) next.push({ v: n.v[j], p: `${n.p}[${j}]` }); }
        else if (t.filter) { const f = filterFn(t.filter); n.v.forEach((v, j) => { if (f(v)) next.push({ v, p: `${n.p}[${j}]` }); }); }
      });
      cur = next;
    });
    return cur;
  }
  DP.register({
    id: "jsonpath", cat: "format", icon: "jsonpath", name: "JSONPath Tester", short: "JSONPath",
    desc: "Pull values out of big JSON with paths like $.store.books[?(@.price < 1000)].title.",
    keywords: "jsonpath json query path filter extract jq select",
    explain: "<p>JSONPath is a small query language for JSON, used by API testing tools, Kubernetes <code>kubectl -o jsonpath</code>, and many integration platforms.</p><p><code>$</code> is the root, <code>.name</code> picks a key, <code>[0]</code> an item, <code>[*]</code> every item, <code>..author</code> searches at any depth, and <code>[?(@.stock &gt; 0)]</code> filters. Each match is listed with its exact path.</p>",
    example: { input: SAMPLE, opts: { path: "$.store.books[?(@.price < 2500)].title" } },
    transform: {
      input: { label: "JSON", placeholder: "Paste JSON", drop: "text" },
      outputLabel: "Matches",
      options: [{ id: "path", type: "text", label: "Path", value: "$..author", placeholder: "$.store.books[*].title", wide: true, mono: true }],
      run(src, o) {
        let data;
        try { data = JSON.parse(src); } catch (e) { return { msg: { t: "bad", text: "The input is not valid JSON." } }; }
        let res;
        try { res = run(data, o.path || "$"); } catch (e) { return { msg: { t: "bad", html: `<b>This path is not valid.</b> ${u.esc(e.message)}.` } }; }
        const out = JSON.stringify(res.length === 1 ? res[0].v : res.map((r) => r.v), null, 2);
        return {
          out, lang: "json", meta: res.length + (res.length === 1 ? " match" : " matches"),
          html: res.length ? `<h3 class="sub-h">${DP.icon("jsonpath")}Where each match lives</h3><div class="table-wrap"><table class="t"><thead><tr><th>#</th><th>Path</th><th>Value</th></tr></thead><tbody>${res.slice(0, 200).map((r, i) => `<tr><td class="n">${i + 1}</td><td>${u.esc(r.p)}</td><td>${u.esc(JSON.stringify(r.v).slice(0, 120))}</td></tr>`).join("")}</tbody></table></div>` : "",
          msg: res.length ? null : { t: "warn", text: "Nothing matched. Check key names, they are case sensitive." }
        };
      }
    }
  });
})();
