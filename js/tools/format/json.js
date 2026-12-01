/* JSON Formatter: pretty print, minify, sort keys, validate, and repair common mistakes */
(function () {
  const u = DP.u;
  const SAMPLE = '{"order":{"id":"ORD-20481","placed":"2026-10-21T18:42:07Z","customer":{"name":"Arjun Mehta","city":"Coimbatore","prime":true},"items":[{"sku":"KB-87","title":"Mechanical keyboard","qty":1,"price":4299.00},{"sku":"USB-C2","title":"USB C cable, 2 m","qty":2,"price":349.50}],"coupon":null,"total":4998.00}}';

  const sortKeys = (v) => Array.isArray(v) ? v.map(sortKeys) : v && typeof v === "object" ? Object.keys(v).sort((a, b) => a.localeCompare(b)).reduce((o, k) => ((o[k] = sortKeys(v[k])), o), {}) : v;
  const depthOf = (v) => (v && typeof v === "object" ? 1 + Math.max(0, ...Object.values(v).map(depthOf)) : 0);
  const countKeys = (v) => Array.isArray(v) ? v.reduce((s, x) => s + countKeys(x), 0) : v && typeof v === "object" ? Object.keys(v).length + Object.values(v).reduce((s, x) => s + countKeys(x), 0) : 0;

  function hint(src) {
    if (/,\s*[}\]]/.test(src)) return "There is a comma right before a closing bracket. JSON does not allow trailing commas.";
    if (/'[^'\n]*'\s*:/.test(src) || /:\s*'[^'\n]*'/.test(src)) return "Strings use single quotes. JSON needs double quotes.";
    if (/[{,]\s*[A-Za-z_$][\w$]*\s*:/.test(src)) return "A key is missing its quotes. Write \"key\": value.";
    if (/\/\/|\/\*/.test(src)) return "The input has comments. Standard JSON does not allow comments.";
    if (/\bundefined\b|\bNaN\b|\bInfinity\b/.test(src)) return "undefined, NaN and Infinity are JavaScript values, not JSON. Use null.";
    return "Check for a missing comma between items, or an unclosed bracket or quote.";
  }
  /* Best effort repair of the mistakes people make by hand */
  function repair(src) {
    const fixes = [];
    let s = src;
    const noComments = s.replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m, str) => str || "");
    if (noComments !== s) { fixes.push("removed comments"); s = noComments; }
    const sq = s.replace(/'((?:\\.|[^'\\])*)'/g, (m, inner) => '"' + inner.replace(/"/g, '\\"') + '"');
    if (sq !== s) { fixes.push("changed single quotes to double"); s = sq; }
    const keys = s.replace(/([{,]\s*)([A-Za-z_$][\w$-]*)(\s*:)/g, '$1"$2"$3');
    if (keys !== s) { fixes.push("quoted bare keys"); s = keys; }
    const tr = s.replace(/,(\s*[}\]])/g, "$1");
    if (tr !== s) { fixes.push("removed trailing commas"); s = tr; }
    const und = s.replace(/\b(undefined|NaN|Infinity|-Infinity)\b/g, "null");
    if (und !== s) { fixes.push("replaced undefined and NaN with null"); s = und; }
    return { s, fixes };
  }
  function errorAt(e, src) {
    let line = null, col = null;
    const m1 = /line (\d+) column (\d+)/i.exec(e.message), m2 = /position (\d+)/i.exec(e.message);
    if (m1) { line = +m1[1]; col = +m1[2]; }
    else if (m2) { const before = src.slice(0, +m2[1]).split("\n"); line = before.length; col = before[before.length - 1].length + 1; }
    let snippet = "";
    if (line) { const L = src.split("\n")[line - 1] || "", start = Math.max(0, col - 40); snippet = `<pre>${u.esc(L.slice(start, start + 80))}\n${" ".repeat(Math.max(0, col - 1 - start))}^</pre>`; }
    return { line, col, snippet };
  }

  DP.register({
    id: "json", cat: "format", icon: "json", name: "JSON Formatter", short: "JSON formatting",
    desc: "Pretty print, minify, sort keys and validate JSON. Errors point to the exact line.",
    keywords: "json format pretty minify validate lint beautify repair",
    explain: "<p>JSON is the text format most APIs use to send data. Real responses often arrive as one long unreadable line.</p><p>Paste a response to make it readable, check a config file before you commit it, or minify it before sending. If it is broken you get the line, the column and the likely cause. Turn on <b>Fix common mistakes</b> to repair trailing commas, single quotes, comments and unquoted keys automatically.</p>",
    example: { input: SAMPLE },
    detect(s) {
      if (!/^[\[{]/.test(s)) return null;
      try { JSON.parse(s); return { score: 95, why: "Valid JSON", sub: "Format, minify or sort its keys" }; }
      catch (e) { return { score: 78, why: "JSON with an error", sub: "Open it to see the exact line" }; }
    },
    transform: {
      input: { label: "Input", placeholder: 'Paste JSON, like {"name": "Asha", "age": 27}', drop: "text" },
      outputLabel: "Formatted",
      empty: "Formatted JSON shows up here.",
      options: [
        { id: "mode", type: "seg", label: "Output", choices: [["pretty", "Pretty"], ["min", "Minify"]], value: "pretty" },
        { id: "indent", type: "select", label: "Indent", choices: [["2", "2 spaces"], ["4", "4 spaces"], ["tab", "Tab"]], value: "2" },
        { id: "sort", type: "check", label: "Sort keys A to Z", value: false },
        { id: "fix", type: "check", label: "Fix common mistakes", value: true }
      ],
      run(src, o) {
        let v, fixes = [];
        try { v = JSON.parse(src); }
        catch (e) {
          const r = o.fix ? repair(src) : null;
          if (r && r.fixes.length) { try { v = JSON.parse(r.s); fixes = r.fixes; } catch (e2) {} }
          if (v === undefined) {
            const at = errorAt(e, src);
            return { msg: { t: "bad", html: `<b>${at.line ? `Problem on line ${at.line}, column ${at.col}.` : "This is not valid JSON."}</b> ${u.esc(hint(src))}${at.snippet}` } };
          }
        }
        if (o.sort) v = sortKeys(v);
        const out = o.mode === "min" ? JSON.stringify(v) : JSON.stringify(v, null, o.indent === "tab" ? "\t" : +o.indent);
        const top = Array.isArray(v) ? `an array of ${v.length} items` : v === null ? "null" : typeof v === "object" ? "an object" : "a " + typeof v;
        return {
          out, lang: "json",
          meta: `${countKeys(v)} keys · depth ${depthOf(v)} · ${u.bytes(u.enc.encode(out).length)}`,
          msg: fixes.length ? { t: "warn", html: `<b>Repaired and valid.</b> I ${u.esc(fixes.join(", "))}. Check the result before you use it.` } : { t: "ok", html: `<b>Valid JSON.</b> Top level is ${top}.` }
        };
      }
    }
  });
})();
