/* JSON Schema validator (draft 7 and 2020-12 core keywords) and schema generator */
(function () {
  const u = DP.u, $ = u.$;
  const SCHEMA = { $schema: "https://json-schema.org/draft/2020-12/schema", type: "object", required: ["id", "email", "items"], properties: { id: { type: "integer", minimum: 1 }, email: { type: "string", format: "email" }, phone: { type: "string", pattern: "^\\+91[6-9]\\d{9}$" }, status: { enum: ["placed", "paid", "shipped"] }, items: { type: "array", minItems: 1, items: { type: "object", required: ["sku", "qty"], properties: { sku: { type: "string" }, qty: { type: "integer", minimum: 1 } } } } }, additionalProperties: false };
  const DATA = { id: 0, email: "priya@acme", phone: "+919876543210", status: "pending", items: [{ sku: "KB-87", qty: 0 }], coupon: "DIWALI" };
  const FORMATS = { email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, uri: /^[a-z][a-z0-9+.-]*:\/\/\S+$/i, url: /^https?:\/\/\S+$/i, date: /^\d{4}-\d{2}-\d{2}$/, "date-time": /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/i, time: /^\d{2}:\d{2}(:\d{2})?/, uuid: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, ipv4: /^(\d{1,3}\.){3}\d{1,3}$/, hostname: /^[a-z0-9.-]+$/i };
  const typeOf = (v) => (v === null ? "null" : Array.isArray(v) ? "array" : typeof v === "number" && Number.isInteger(v) ? "integer" : typeof v);
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function validate(root) {
    const errors = [];
    const resolve = (ref) => { if (!ref.startsWith("#")) throw new Error("Only local $ref like #/$defs/Name are supported"); return ref.slice(1).split("/").filter(Boolean).reduce((a, k) => a && a[decodeURIComponent(k.replace(/~1/g, "/").replace(/~0/g, "~"))], root); };
    function v(s, x, path, out) {
      if (s === true || s === undefined) return; if (s === false) { out.push([path, "No value is allowed here"]); return; }
      if (s.$ref) return v(resolve(s.$ref), x, path, out);
      const t = typeOf(x);
      if (s.type) { const ts = [].concat(s.type); if (!ts.some((k) => k === t || (k === "number" && t === "integer"))) { out.push([path, `Should be ${ts.join(" or ")}, got ${t}`]); return; } }
      if (s.enum && !s.enum.some((e) => eq(e, x))) out.push([path, `Must be one of ${s.enum.map((e) => JSON.stringify(e)).join(", ")}`]);
      if ("const" in s && !eq(s.const, x)) out.push([path, `Must equal ${JSON.stringify(s.const)}`]);
      if (t === "number" || t === "integer") {
        if (s.minimum != null && x < s.minimum) out.push([path, `Must be at least ${s.minimum}`]);
        if (s.maximum != null && x > s.maximum) out.push([path, `Must be at most ${s.maximum}`]);
        if (typeof s.exclusiveMinimum === "number" && x <= s.exclusiveMinimum) out.push([path, `Must be more than ${s.exclusiveMinimum}`]);
        if (typeof s.exclusiveMaximum === "number" && x >= s.exclusiveMaximum) out.push([path, `Must be less than ${s.exclusiveMaximum}`]);
        if (s.multipleOf && Math.abs(x / s.multipleOf - Math.round(x / s.multipleOf)) > 1e-9) out.push([path, `Must be a multiple of ${s.multipleOf}`]);
      }
      if (t === "string") {
        const len = Array.from(x).length;
        if (s.minLength != null && len < s.minLength) out.push([path, `Must be at least ${s.minLength} characters`]);
        if (s.maxLength != null && len > s.maxLength) out.push([path, `Must be at most ${s.maxLength} characters`]);
        if (s.pattern && !new RegExp(s.pattern, "u").test(x)) out.push([path, `Must match the pattern ${s.pattern}`]);
        if (s.format && FORMATS[s.format] && !FORMATS[s.format].test(x)) out.push([path, `Is not a valid ${s.format}`]);
      }
      if (t === "array") {
        if (s.minItems != null && x.length < s.minItems) out.push([path, `Needs at least ${s.minItems} items`]);
        if (s.maxItems != null && x.length > s.maxItems) out.push([path, `Allows at most ${s.maxItems} items`]);
        if (s.uniqueItems && new Set(x.map((i) => JSON.stringify(i))).size !== x.length) out.push([path, "Items must be unique"]);
        const pre = s.prefixItems || (Array.isArray(s.items) ? s.items : null);
        x.forEach((it, i) => { if (pre && i < pre.length) v(pre[i], it, `${path}[${i}]`, out); else if (s.items && !Array.isArray(s.items)) v(s.items, it, `${path}[${i}]`, out); });
        if (s.contains && !x.some((it) => { const o2 = []; v(s.contains, it, path, o2); return !o2.length; })) out.push([path, "No item matches the contains rule"]);
      }
      if (t === "object") {
        (s.required || []).forEach((k) => { if (!(k in x)) out.push([`${path}.${k}`, "Is required but missing"]); });
        const props = s.properties || {};
        Object.keys(x).forEach((k) => {
          if (props[k] !== undefined) v(props[k], x[k], `${path}.${k}`, out);
          else if (s.patternProperties && Object.keys(s.patternProperties).some((p) => new RegExp(p, "u").test(k))) Object.keys(s.patternProperties).forEach((p) => { if (new RegExp(p, "u").test(k)) v(s.patternProperties[p], x[k], `${path}.${k}`, out); });
          else if (s.additionalProperties === false) out.push([`${path}.${k}`, "Is not allowed, the schema has additionalProperties: false"]);
          else if (s.additionalProperties && typeof s.additionalProperties === "object") v(s.additionalProperties, x[k], `${path}.${k}`, out);
        });
        if (s.minProperties != null && Object.keys(x).length < s.minProperties) out.push([path, `Needs at least ${s.minProperties} keys`]);
        if (s.maxProperties != null && Object.keys(x).length > s.maxProperties) out.push([path, `Allows at most ${s.maxProperties} keys`]);
      }
      if (s.allOf) s.allOf.forEach((sub) => v(sub, x, path, out));
      const passes = (sub) => { const o2 = []; v(sub, x, path, o2); return !o2.length; };
      if (s.anyOf && !s.anyOf.some(passes)) out.push([path, "Does not match any of the anyOf options"]);
      if (s.oneOf) { const n = s.oneOf.filter(passes).length; if (n !== 1) out.push([path, n ? `Matches ${n} oneOf options, needs exactly one` : "Does not match any oneOf option"]); }
      if (s.not && passes(s.not)) out.push([path, "Matches a schema it must not match"]);
      if (s.if) { const ok = passes(s.if); if (ok && s.then) v(s.then, x, path, out); if (!ok && s.else) v(s.else, x, path, out); }
    }
    return (data) => { errors.length = 0; v(root, data, "$", errors); return errors.slice(); };
  }
  function infer(x) {
    const t = typeOf(x);
    if (t === "object") return { type: "object", required: Object.keys(x), properties: Object.fromEntries(Object.keys(x).map((k) => [k, infer(x[k])])) };
    if (t === "array") return x.length ? { type: "array", items: infer(x[0]) } : { type: "array" };
    if (t === "string") { const f = ["date-time", "date", "email", "uuid", "uri"].find((k) => FORMATS[k].test(x)); return f ? { type: "string", format: f } : { type: "string" }; }
    return { type: t };
  }
  DP.register({
    id: "json-schema", cat: "format", icon: "jsonschema", name: "JSON Schema Validator", short: "JSON Schema",
    desc: "Check JSON against a schema and see every error with its path, or generate a schema from a sample.",
    keywords: "json schema validate validator draft ajv openapi contract",
    explain: "<p>A JSON Schema describes what valid data looks like: which fields are required, their types, allowed values and formats. OpenAPI specs, form builders and config files use it.</p><p>Paste a schema and some data to see every problem with its exact path. Use <b>Generate from data</b> to start a schema from a real response. Supports the common draft 7 and 2020-12 keywords, including <code>$ref</code> to local definitions.</p>",
    example: null,
    mount(body, api) {
      body.innerHTML = `
        <div class="toolbar"><button class="btn" type="button" data-gen>${DP.icon("sparkles")}Generate schema from data</button></div>
        <div class="panes two">
          <div class="pane"><div class="pane-head"><h2>Schema</h2></div><textarea class="code mid" id="jsS" spellcheck="false" placeholder="Paste a JSON Schema"></textarea></div>
          <div class="pane"><div class="pane-head"><h2>Data</h2></div><textarea class="code mid" id="jsD" spellcheck="false" placeholder="Paste JSON to check"></textarea></div>
        </div>
        <div class="pane"><div class="pane-head"><h2>Result</h2><span class="grow"></span><span data-pill class="pills"></span></div><div data-out></div></div>`;
      const S = $("#jsS", body), D = $("#jsD", body);
      let summary = "";
      function run() {
        const out = $("[data-out]", body), pill = $("[data-pill]", body);
        let s, d;
        try { s = JSON.parse(S.value); } catch (e) { out.innerHTML = DP.ui.msg({ t: "bad", text: "The schema is not valid JSON." }); pill.innerHTML = ""; return; }
        try { d = JSON.parse(D.value); } catch (e) { out.innerHTML = DP.ui.msg({ t: "bad", text: "The data is not valid JSON." }); pill.innerHTML = ""; return; }
        let errs;
        try { errs = validate(s)(d); } catch (e) { out.innerHTML = DP.ui.msg({ t: "bad", text: e.message }); return; }
        summary = errs.length ? errs.map(([p, m]) => `${p}: ${m}`).join("\n") : "Valid";
        pill.innerHTML = errs.length ? `<span class="pill bad">${errs.length} ${errs.length === 1 ? "error" : "errors"}</span>` : `<span class="pill ok">${DP.icon("check")}Valid</span>`;
        out.innerHTML = errs.length ? `<div class="rows">${errs.map(([p, m]) => `<div class="row"><span class="lbl mono">${u.esc(p)}</span><span class="val plain">${u.esc(m)}</span></div>`).join("")}</div>` : DP.ui.msg({ t: "ok", html: "<b>The data matches the schema.</b>" });
      }
      $("[data-gen]", body).addEventListener("click", () => { try { const d = JSON.parse(D.value); S.value = JSON.stringify(Object.assign({ $schema: "https://json-schema.org/draft/2020-12/schema" }, infer(d)), null, 2); run(); u.toast("Schema generated from the data"); } catch (e) { u.toast("The data is not valid JSON"); } });
      const save = () => api.remember(JSON.stringify({ s: S.value, d: D.value }));
      [S, D].forEach((x) => x.addEventListener("input", () => { run(); save(); }));
      const set = (v) => { let o = null; try { o = typeof v === "string" ? JSON.parse(v) : v; } catch (e) {} if (o && "s" in o) { S.value = o.s; D.value = o.d; } else { S.value = JSON.stringify(SCHEMA, null, 2); D.value = JSON.stringify(DATA, null, 2); } run(); };
      return { run, set, copy: () => summary, get: () => JSON.stringify({ s: S.value, d: D.value }), blank: '{"s":"","d":""}', focus: () => S.focus(), clear: () => { S.value = ""; D.value = ""; run(); }, label: () => "Schema and data" };
    }
  });
})();
