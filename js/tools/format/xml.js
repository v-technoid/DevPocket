/* XML formatter and validator using the browser's own XML parser */
(function () {
  const u = DP.u;
  const SAMPLE = '<?xml version="1.0" encoding="UTF-8"?><invoice id="INV-2026-0187" currency="INR"><seller><name>Acme Tools Pvt Ltd</name><gstin>33ABCDE1234F1Z5</gstin></seller><lines><line sku="KB-87" qty="1"><desc>Mechanical keyboard</desc><amount>4299.00</amount></line><line sku="USB-C2" qty="2"><desc>USB C cable &amp; adapter</desc><amount>699.00</amount></line></lines><!-- GST included --><total>4998.00</total></invoice>';
  const escText = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const escAttr = (s) => escText(s).replace(/"/g, "&quot;");

  function serialize(node, ind, depth, min) {
    const pad = min ? "" : ind.repeat(depth), nl = min ? "" : "\n";
    switch (node.nodeType) {
      case 1: {
        const attrs = Array.from(node.attributes).map((a) => ` ${a.name}="${escAttr(a.value)}"`).join("");
        const kids = Array.from(node.childNodes).filter((k) => !(k.nodeType === 3 && !k.nodeValue.trim()));
        if (!kids.length) return `${pad}<${node.nodeName}${attrs}/>`;
        if (kids.length === 1 && kids[0].nodeType === 3) return `${pad}<${node.nodeName}${attrs}>${escText(min ? kids[0].nodeValue.trim() : kids[0].nodeValue.trim())}</${node.nodeName}>`;
        return `${pad}<${node.nodeName}${attrs}>${nl}${kids.map((k) => serialize(k, ind, depth + 1, min)).join(nl)}${nl}${pad}</${node.nodeName}>`;
      }
      case 3: return pad + escText(node.nodeValue.trim());
      case 4: return `${pad}<![CDATA[${node.nodeValue}]]>`;
      case 7: return `${pad}<?${node.target} ${node.data}?>`;
      case 8: return min ? "" : `${pad}<!--${node.nodeValue}-->`;
    }
    return "";
  }
  const countEls = (n) => (n.nodeType === 1 ? 1 : 0) + Array.from(n.childNodes || []).reduce((s, k) => s + countEls(k), 0);

  DP.register({
    id: "xml", cat: "format", icon: "xml", name: "XML Formatter", short: "XML formatting",
    desc: "Indent, minify and validate XML, SOAP responses, sitemaps and Android layout files.",
    keywords: "xml format pretty minify validate soap sitemap svg",
    explain: "<p>XML is an older tag based data format still used in SOAP APIs, bank and GST integrations, RSS feeds, sitemaps, Maven files and Android layouts.</p><p>Paste XML to indent it, minify it, or find the exact place a tag is not closed.</p>",
    example: { input: SAMPLE },
    detect(s) { return /^<(\?xml|[A-Za-z][\w:-]*[\s>])/.test(s) && /<\/[\w:-]+>\s*$|\/>\s*$/.test(s) ? { score: 66, why: "Looks like XML", sub: "Indent and validate it" } : null; },
    transform: {
      input: { label: "XML", placeholder: "Paste XML", drop: "text" },
      outputLabel: "Formatted",
      options: [
        { id: "mode", type: "seg", label: "Output", choices: [["pretty", "Pretty"], ["min", "Minify"]], value: "pretty" },
        { id: "indent", type: "select", label: "Indent", choices: [["2", "2 spaces"], ["4", "4 spaces"], ["tab", "Tab"]], value: "2" }
      ],
      run(src, o) {
        const doc = new DOMParser().parseFromString(src.trim(), "application/xml");
        const err = doc.getElementsByTagName("parsererror")[0];
        if (err) {
          const text = err.textContent.replace(/\s+/g, " ").replace(/^.*?error[^:]*:\s*/i, "").trim();
          return { msg: { t: "bad", html: `<b>This XML is not well formed.</b> ${u.esc(text.slice(0, 260))}` } };
        }
        const ind = o.indent === "tab" ? "\t" : " ".repeat(+o.indent), min = o.mode === "min";
        const decl = /^\s*<\?xml[^>]*\?>/.exec(src);
        const body = Array.from(doc.childNodes).map((n) => serialize(n, ind, 0, min)).filter(Boolean).join(min ? "" : "\n");
        const out = (decl ? decl[0].trim() + (min ? "" : "\n") : "") + body;
        return { out, meta: `${countEls(doc)} elements · ${u.bytes(u.enc.encode(out).length)}`, msg: { t: "ok", html: `<b>Well formed XML.</b> Root element is <code>${u.esc(doc.documentElement.nodeName)}</code>.` } };
      }
    }
  });
})();
