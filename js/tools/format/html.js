/* HTML formatter and minifier */
(function () {
  const u = DP.u;
  const SAMPLE = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Orders</title><link rel="stylesheet" href="app.css"></head><body><!-- main layout --><header class="top"><nav><a href="/">Home</a><a href="/orders" class="active">Orders</a></nav></header><main><h1>Recent orders</h1><ul class="list"><li>ORD-20481 <strong>₹4,998</strong></li><li>ORD-20482 <em>pending</em></li></ul><pre>  keep   this\n  spacing</pre><button type="button" disabled>Load more</button></main><script>console.log("ready")</script></body></html>';
  const VOID = new Set("area base br col embed hr img input link meta param source track wbr".split(" "));
  const INLINE = new Set("a abbr b bdi bdo br cite code data dfn em i kbd mark q s samp small span strong sub sup time u var label".split(" "));
  const RAW = new Set(["pre", "textarea", "script", "style"]);
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const attrs = (el) => Array.from(el.attributes).map((a) => (a.value === "" ? " " + a.name : ` ${a.name}="${a.value.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"`)).join("");
  function inlineOnly(el) { return Array.from(el.childNodes).every((n) => n.nodeType === 3 || (n.nodeType === 1 && INLINE.has(n.localName) && inlineOnly(n))); }
  function ser(node, ind, d, o) {
    const pad = ind.repeat(d);
    if (node.nodeType === 3) { const t = node.nodeValue.replace(/\s+/g, " ").trim(); return t ? pad + esc(t) : ""; }
    if (node.nodeType === 8) return o.comments ? "" : `${pad}<!--${node.nodeValue}-->`;
    if (node.nodeType !== 1) return "";
    const tag = node.localName, open = `<${tag}${attrs(node)}>`;
    if (VOID.has(tag)) return pad + open;
    const kids = tag === "template" ? node.content.childNodes : node.childNodes;
    if (RAW.has(tag)) return `${pad}${open}${tag === "pre" || tag === "textarea" ? esc(node.textContent) : node.textContent}</${tag}>`;
    if (!kids.length) return `${pad}${open}</${tag}>`;
    if (inlineOnly(node)) {
      const inner = node.innerHTML.replace(/\s+/g, " ").trim();
      if (inner.length + open.length < 100) return `${pad}${open}${inner}</${tag}>`;
    }
    const body = Array.from(kids).map((k) => ser(k, ind, d + 1, o)).filter(Boolean).join("\n");
    return `${pad}${open}\n${body}\n${pad}</${tag}>`;
  }
  function minify(src, o) {
    const keep = [];
    let s = src.replace(/<(pre|textarea|script|style)\b[\s\S]*?<\/\1>/gi, (m) => { keep.push(m); return `\u0001${keep.length - 1}\u0001`; });
    if (o.comments) s = s.replace(/<!--(?!\[if)[\s\S]*?-->/g, "");
    s = s.replace(/>\s+</g, "><").replace(/\s{2,}/g, " ").trim();
    return s.replace(/\u0001(\d+)\u0001/g, (m, i) => keep[+i]);
  }
  DP.register({
    id: "html", cat: "format", icon: "html", name: "HTML Formatter", short: "HTML formatting",
    desc: "Indent messy or minified HTML so it is readable, or minify it to save bytes.",
    keywords: "html format beautify pretty minify indent markup",
    explain: "<p>HTML copied from a browser's view source, an email template or a CMS is often one huge line. Formatting puts each block element on its own line and indents children, so you can see the structure.</p><p>Short inline content like links and bold text stays on one line. The contents of <code>pre</code>, <code>textarea</code>, <code>script</code> and <code>style</code> are never changed.</p>",
    example: { input: SAMPLE },
    transform: {
      input: { label: "HTML", placeholder: "Paste HTML", drop: "text" },
      outputLabel: "Formatted",
      options: [
        { id: "mode", type: "seg", label: "Output", choices: [["pretty", "Pretty"], ["min", "Minify"]], value: "pretty" },
        { id: "indent", type: "select", label: "Indent", choices: [["2", "2 spaces"], ["4", "4 spaces"], ["tab", "Tab"]], value: "2" },
        { id: "comments", type: "check", label: "Remove comments", value: false }
      ],
      run(src, o) {
        if (o.mode === "min") { const out = minify(src, o); return { out, meta: `${u.bytes(src.length)} → ${u.bytes(out.length)} · ${Math.round((1 - out.length / src.length) * 100)}% smaller` }; }
        const ind = o.indent === "tab" ? "\t" : " ".repeat(+o.indent);
        const doctype = /^\s*<!doctype[^>]*>/i.exec(src);
        const full = /<html[\s>]/i.test(src);
        let out;
        if (full) { const doc = new DOMParser().parseFromString(src, "text/html"); out = ser(doc.documentElement, ind, 0, o); }
        else { const t = document.createElement("template"); t.innerHTML = src; out = Array.from(t.content.childNodes).map((n) => ser(n, ind, 0, o)).filter(Boolean).join("\n"); }
        if (doctype) out = doctype[0].trim() + "\n" + out;
        return { out, meta: out.split("\n").length + " lines" };
      }
    }
  });
})();
