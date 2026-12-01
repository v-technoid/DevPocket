/* JSON to TypeScript: infer interfaces from a sample response */
(function () {
  const u = DP.u;
  const SAMPLE = JSON.stringify({ id: 4821, name: "Priya Raman", email: "priya@acme.dev", verified: true, roles: ["admin", "billing"], profile: { avatarUrl: "https://cdn.acme.dev/a/4821.png", bio: null, joined: "2024-02-11" }, orders: [{ id: "ORD-1", total: 4998, items: [{ sku: "KB-87", qty: 1 }] }, { id: "ORD-2", total: 349.5, coupon: "DIWALI", items: [] }] }, null, 2);
  const pascal = (s) => u.words(String(s)).map(u.cap).join("") || "Item";
  const singular = (s) => s.replace(/ies$/i, "y").replace(/(ss|us)$/i, "$1").replace(/s$/i, "");
  const safeKey = (k) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k));

  function generate(root, rootName, o) {
    const defs = new Map(), used = new Set();
    const uniq = (n) => { let x = n, i = 2; while (used.has(x)) x = n + i++; used.add(x); return x; };
    function many(values, hint) {
      const types = new Set(); const objs = [], arrs = [];
      values.forEach((v) => {
        if (v === null) types.add("null");
        else if (Array.isArray(v)) arrs.push(v);
        else if (typeof v === "object") objs.push(v);
        else types.add(typeof v);
      });
      if (objs.length) types.add(objType(objs, hint));
      if (arrs.length) {
        const inner = many([].concat(...arrs), singular(hint));
        types.add(inner === "never" ? "unknown[]" : /[|&]/.test(inner) ? `(${inner})[]` : inner + "[]");
      }
      if (!types.size) return "never";
      return Array.from(types).join(" | ");
    }
    function objType(objs, hint) {
      const name = uniq(pascal(hint));
      defs.set(name, null);
      const keys = []; objs.forEach((ob) => Object.keys(ob).forEach((k) => { if (!keys.includes(k)) keys.push(k); }));
      const lines = keys.map((k) => {
        const present = objs.filter((ob) => k in ob);
        const optional = o.optional && present.length < objs.length;
        return `  ${o.readonly ? "readonly " : ""}${safeKey(k)}${optional ? "?" : ""}: ${many(present.map((ob) => ob[k]), k)};`;
      });
      defs.set(name, lines.join("\n"));
      return name;
    }
    const top = many([root], rootName);
    const ex = o.exp ? "export " : "";
    let out = "";
    defs.forEach((body, name) => {
      out += o.kind === "type" ? `${ex}type ${name} = {\n${body}\n};\n\n` : `${ex}interface ${name} {\n${body}\n}\n\n`;
    });
    if (!defs.has(top)) out = `${ex}type ${pascal(rootName)} = ${top};\n\n` + out;
    return { out: out.trim() + "\n", count: defs.size };
  }

  DP.register({
    id: "json-ts", cat: "format", icon: "ts", name: "JSON → TypeScript", short: "type generation",
    desc: "Paste an API response and get TypeScript interfaces, with optional fields and unions worked out.",
    keywords: "typescript types interface json ts generate model",
    explain: "<p>TypeScript needs types for the data your app receives. Writing them by hand from a big API response is slow and easy to get wrong.</p><p>Paste a real response. Nested objects become their own interfaces, arrays of objects are merged so fields that are sometimes missing become optional (<code>coupon?</code>), and mixed values become unions like <code>string | null</code>.</p>",
    example: { input: SAMPLE },
    transform: {
      input: { label: "JSON sample", placeholder: "Paste a JSON response", drop: "text" },
      outputLabel: "TypeScript",
      options: [
        { id: "name", type: "text", label: "Root name", value: "User", placeholder: "Root" },
        { id: "kind", type: "seg", label: "Style", choices: [["interface", "interface"], ["type", "type"]], value: "interface" },
        { id: "exp", type: "check", label: "export", value: true },
        { id: "optional", type: "check", label: "Optional when missing", value: true },
        { id: "readonly", type: "check", label: "readonly", value: false }
      ],
      run(src, o) {
        let v;
        try { v = JSON.parse(src); } catch (e) { return { msg: { t: "bad", html: "<b>This is not valid JSON.</b> Fix it in the JSON Formatter first." } }; }
        const r = generate(v, o.name || "Root", o);
        return { out: r.out, meta: r.count + (r.count === 1 ? " type" : " types"), msg: { t: "ok", text: "Types are inferred from this one sample. Check fields that could be null in other responses." } };
      }
    }
  });
})();
