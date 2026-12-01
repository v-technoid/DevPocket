/* Query string and JSON, both directions, with nested brackets and repeated keys */
(function () {
  function parse(qs) {
    const out = {};
    qs.replace(/^.*\?/, "").replace(/#.*$/, "").split("&").filter(Boolean).forEach((pair) => {
      const i = pair.indexOf("=");
      const dec = (s) => { try { return decodeURIComponent(s.replace(/\+/g, " ")); } catch (e) { return s; } };
      const k = dec(i < 0 ? pair : pair.slice(0, i)), v = i < 0 ? "" : dec(pair.slice(i + 1));
      const parts = k.replace(/\]/g, "").split("["); let cur = out;
      parts.forEach((p, j) => {
        const last = j === parts.length - 1;
        if (p === "") { if (!Array.isArray(cur)) return; if (last) cur.push(v); else { const o = {}; cur.push(o); cur = o; } return; }
        if (last) { if (p in cur) cur[p] = [].concat(cur[p], v); else cur[p] = v; return; }
        if (cur[p] == null || typeof cur[p] !== "object") cur[p] = parts[j + 1] === "" ? [] : {};
        cur = cur[p];
      });
    });
    return out;
  }
  function build(obj, o) {
    const out = [];
    const enc = (s) => encodeURIComponent(s).replace(/%20/g, o.plus ? "+" : "%20");
    const walk = (v, key) => {
      if (Array.isArray(v)) v.forEach((x, i) => (x && typeof x === "object" ? walk(x, `${key}[${i}]`) : out.push(`${o.arr === "brackets" ? enc(key + "[]") : o.arr === "index" ? enc(`${key}[${i}]`) : enc(key)}=${enc(String(x))}`)));
      else if (v && typeof v === "object") Object.keys(v).forEach((k) => walk(v[k], key ? `${key}[${k}]` : k));
      else out.push(`${enc(key)}=${enc(v == null ? "" : String(v))}`);
    };
    walk(obj, "");
    return out.join("&");
  }
  const typed = (v) => (Array.isArray(v) ? v.map(typed) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, typed(x)])) : v === "true" ? true : v === "false" ? false : /^-?\d+(\.\d+)?$/.test(v) && v.length < 16 ? +v : v);
  DP.register({
    id: "query-string", cat: "format", icon: "querystring", name: "Query String ⇄ JSON", short: "query strings",
    desc: "Turn a URL query string into JSON, nested brackets and repeated keys included, or build one from JSON.",
    keywords: "query string querystring url params json qs search params form urlencoded",
    explain: "<p>Query strings carry data after the <code>?</code> in a URL, and form posts send the same format. Frameworks like PHP, Rails and Express read <code>filter[city]=Chennai</code> as a nested object and <code>tag=a&amp;tag=b</code> as a list.</p><p>Convert a long query string into readable JSON, or build a correct, encoded query string from JSON for a test or a link.</p>",
    example: { input: "https://shop.acme.dev/search?q=wireless+keyboard&filter[city]=Chennai&filter[price][max]=5000&tag=mechanical&tag=rgb&page=2&inStock=true", opts: { dir: "q2j" } },
    transform: {
      input: { label: "Input", placeholder: "Paste a URL, a query string or JSON", size: "short" },
      swap: "dir",
      options: [
        { id: "dir", type: "seg", label: "Direction", choices: [["q2j", "Query → JSON"], ["j2q", "JSON → Query"]], value: "q2j" },
        { id: "typed", type: "check", label: "Numbers and true/false", value: true },
        { id: "arr", type: "select", label: "Lists as", choices: [["repeat", "tag=a&tag=b"], ["brackets", "tag[]=a"], ["index", "tag[0]=a"]], value: "repeat" },
        { id: "plus", type: "check", label: "Spaces as +", value: true }
      ],
      run(src, o) {
        if (o.dir === "q2j") { let v = parse(src.trim()); if (o.typed) v = typed(v); return { out: JSON.stringify(v, null, 2), lang: "json", meta: Object.keys(v).length + " top level keys" }; }
        let obj; try { obj = JSON.parse(src); } catch (e) { return { msg: { t: "bad", text: "This is not valid JSON." } }; }
        const out = build(obj, o);
        return { out: "?" + out, meta: out.split("&").length + " parameters" };
      }
    }
  });
})();
