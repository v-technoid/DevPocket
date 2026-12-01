/* Text wrap and unwrap: reflow to a width, add comment prefixes, or join hard wrapped lines */
(function () {
  DP.register({
    id: "wrap", cat: "text", icon: "wrap", name: "Text Wrap", short: "wrapping text",
    desc: "Wrap text to a column width with comment prefixes like // or #, or join hard wrapped lines back together.",
    keywords: "wrap text reflow column width 80 comment prefix unwrap join lines commit body",
    explain: "<p>Commit message bodies, code comments and plain text emails read best at 72 to 80 characters a line. Wrapping by hand is tedious, and pasted text often arrives already broken at the wrong width.</p><p>Wrap reflows each paragraph to your width and can add a prefix such as <code>// </code>, <code># </code> or <code>&gt; </code>. Unwrap joins lines inside each paragraph back into one long line, which is what web forms and Markdown want.</p>",
    example: { input: "DevPocket keeps every small developer tool in one browser tab and works with no internet at all, so you can format JSON on a flight, decode a token behind a broken VPN, or test a regex at a client site without Wi-Fi.\n\nNothing is uploaded. Your tokens, logs and configs stay on your own machine, which matters when you are debugging production.", opts: { mode: "wrap", width: 60, prefix: "// " } },
    transform: {
      input: { label: "Text", placeholder: "Paste text", drop: "text" },
      outputLabel: "Result",
      options: [
        { id: "mode", type: "seg", label: "Mode", choices: [["wrap", "Wrap"], ["unwrap", "Unwrap"]], value: "wrap" },
        { id: "width", type: "number", label: "Width", value: 72, min: 10, max: 400 },
        { id: "prefix", type: "text", label: "Prefix", value: "", placeholder: "// or # or >", mono: true },
        { id: "long", type: "check", label: "Break very long words", value: false }
      ],
      run(src, o) {
        const paras = src.replace(/\r/g, "").split(/\n\s*\n/);
        if (o.mode === "unwrap") { const strip = new RegExp("^\\s*(?:" + (o.prefix ? o.prefix.trim().replace(/[.*+?^${}()|[\]\\/]/g, "\\$&") : "(?://|#|>|\\*)") + ")?\\s?", "gm"); return { out: paras.map((p) => p.replace(strip, "").replace(/\s*\n\s*/g, " ").trim()).join("\n\n"), meta: paras.length + " paragraphs" }; }
        const W = Math.max(10, (+o.width || 72) - o.prefix.length);
        const lines = paras.map((p) => {
          const words = p.replace(/\s+/g, " ").trim().split(" ");
          const out = []; let cur = "";
          words.forEach((w) => {
            while (o.long && w.length > W) { if (cur) { out.push(cur); cur = ""; } out.push(w.slice(0, W)); w = w.slice(W); }
            if (!cur) cur = w; else if ((cur + " " + w).length <= W) cur += " " + w; else { out.push(cur); cur = w; }
          });
          if (cur) out.push(cur);
          return out.map((l) => o.prefix + l).join("\n");
        });
        const out = lines.join("\n" + o.prefix.trimEnd() + "\n");
        const longest = Math.max(...out.split("\n").map((l) => l.length));
        return { out, meta: `${out.split("\n").length} lines · longest ${longest}` };
      }
    }
  });
})();
