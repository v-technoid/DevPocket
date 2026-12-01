/* JSON and CSV, both directions, with nested objects flattened to dot paths */
(function () {
  const u = DP.u;
  const SAMPLE = JSON.stringify([
    { id: 101, name: "Priya Raman", email: "priya@acme.dev", address: { city: "Chennai", pincode: "600017" }, active: true },
    { id: 102, name: "Arjun Mehta", email: "arjun@acme.dev", address: { city: "Coimbatore", pincode: "641001" }, active: false },
    { id: 103, name: "Sara \"Sam\" Khan", email: "sara@acme.dev", address: { city: "Pune", pincode: "411001" }, active: true }
  ], null, 2);

  function parseCSV(text, delim) {
    const rows = []; let row = [], field = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
        else field += c;
      } else if (c === '"' && field === "") q = true;
      else if (c === delim) { row.push(field); field = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(field); rows.push(row); row = []; field = ""; }
      else field += c;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    return rows.filter((r) => !(r.length === 1 && r[0] === ""));
  }
  const cell = (v, delim) => { const s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v); return /[",\n\r]/.test(s) || s.includes(delim) || /^\s|\s$/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  function flatten(obj, prefix, out) {
    Object.keys(obj).forEach((k) => {
      const v = obj[k], key = prefix ? prefix + "." + k : k;
      if (v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length) flatten(v, key, out);
      else out[key] = v;
    });
    return out;
  }
  function unflatten(obj) {
    const out = {};
    Object.keys(obj).forEach((k) => { const parts = k.split("."); let cur = out; parts.forEach((p, i) => { if (i === parts.length - 1) cur[p] = obj[k]; else cur = cur[p] = cur[p] && typeof cur[p] === "object" ? cur[p] : {}; }); });
    return out;
  }
  const typed = (s) => (s === "" ? "" : s === "true" ? true : s === "false" ? false : s === "null" ? null : /^-?(0|[1-9]\d*)(\.\d+)?$/.test(s) && s.length < 16 ? Number(s) : s);
  function preview(rows) {
    const head = rows[0], body = rows.slice(1, 51);
    return `<div class="table-wrap"><table class="t"><thead><tr><th>#</th>${head.map((h) => `<th>${u.esc(h)}</th>`).join("")}</tr></thead><tbody>${body.map((r, i) => `<tr><td class="n">${i + 1}</td>${head.map((_, j) => `<td>${u.esc(r[j] == null ? "" : r[j])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }

  DP.register({
    id: "csv", cat: "format", icon: "csv", name: "JSON ⇄ CSV", short: "CSV conversion",
    desc: "Turn a JSON array into a spreadsheet ready CSV, or a CSV export into JSON. Nested fields are flattened.",
    keywords: "csv json convert excel spreadsheet table tsv",
    explain: "<p>CSV is the plain text table format that Excel, Google Sheets and databases import and export. JSON is what APIs return.</p><p>Convert an API response to CSV to open it in a spreadsheet, or turn an export into JSON for a script or seed file. Nested objects become columns like <code>address.city</code>, and quotes or commas inside values are escaped correctly.</p>",
    example: { input: SAMPLE, opts: { dir: "j2c" } },
    detect(s) {
      const lines = s.split("\n").filter(Boolean);
      if (lines.length < 2 || /^[\[{]/.test(s)) return null;
      const counts = lines.slice(0, 6).map((l) => (l.match(/,/g) || []).length);
      if (counts[0] >= 1 && counts.every((c) => c === counts[0])) return { score: 58, why: "Looks like CSV", sub: "Convert it to JSON", value: { input: s, opts: { dir: "c2j" } } };
      return null;
    },
    transform: {
      input: { label: "Input", placeholder: "Paste a JSON array or CSV text", drop: "text" },
      swap: "dir", slow: true,
      options: [
        { id: "dir", type: "seg", label: "Direction", choices: [["j2c", "JSON → CSV"], ["c2j", "CSV → JSON"]], value: "j2c" },
        { id: "delim", type: "select", label: "Delimiter", choices: [[",", "Comma"], [";", "Semicolon"], ["\t", "Tab"], ["|", "Pipe"]], value: "," },
        { id: "typed", type: "check", label: "Detect numbers and true/false", value: true },
        { id: "nest", type: "check", label: "Nest dot columns", value: true }
      ],
      run(src, o) {
        if (o.dir === "j2c") {
          let data;
          try { data = JSON.parse(src); } catch (e) { return { msg: { t: "bad", html: "<b>This is not valid JSON.</b> Use the JSON Formatter to find the error first." } }; }
          if (!Array.isArray(data)) data = [data];
          const flat = data.map((r) => (r && typeof r === "object" ? flatten(r, "", {}) : { value: r }));
          const keys = []; flat.forEach((r) => Object.keys(r).forEach((k) => { if (!keys.includes(k)) keys.push(k); }));
          const rows = [keys].concat(flat.map((r) => keys.map((k) => r[k])));
          const out = rows.map((r) => r.map((v) => cell(v, o.delim)).join(o.delim)).join("\n");
          return { out, meta: `${flat.length} rows · ${keys.length} columns`, html: preview(rows.map((r) => r.map((v) => (v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v))))), msg: { t: "ok", text: "Converted. A preview of the table is below the output." } };
        }
        const rows = parseCSV(src, o.delim);
        if (!rows.length) return { msg: { t: "bad", text: "No rows found." } };
        const head = rows[0].map((h, i) => h.trim() || "column" + (i + 1));
        const objs = rows.slice(1).map((r) => { const ob = {}; head.forEach((h, i) => (ob[h] = o.typed ? typed(r[i] == null ? "" : r[i]) : r[i] == null ? "" : r[i])); return o.nest ? unflatten(ob) : ob; });
        const uneven = rows.slice(1).filter((r) => r.length !== head.length).length;
        return { out: JSON.stringify(objs, null, 2), lang: "json", meta: `${objs.length} rows · ${head.length} columns`, msg: uneven ? { t: "warn", text: `${uneven} rows have a different number of cells than the header. Check the delimiter.` } : { t: "ok", text: "Converted to JSON." } };
      }
    }
  });
})();
