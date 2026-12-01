/* CSS formatter and minifier */
(function () {
  const u = DP.u;
  const SAMPLE = ":root{--brand:#C2410C;--radius:12px}/* buttons */.btn{display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border-radius:var(--radius);background:var(--brand);color:#ffffff;font:600 15px/1.2 system-ui,sans-serif}.btn:hover,.btn:focus-visible{filter:brightness(1.08)}@media (max-width:600px){.btn{width:100%;justify-content:center}.nav a::after{content:\"→ \"}}@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}";
  function tokenize(css) {
    const out = []; const re = /\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[{};]|[^{};"'\/]+|\//g; let m;
    while ((m = re.exec(css))) out.push(m[0]);
    return out;
  }
  function pretty(css, ind, dropComments) {
    let depth = 0, buf = "", out = "";
    const flushDecl = () => { const t = buf.replace(/\s+/g, " ").trim(); buf = ""; return t; };
    tokenize(css).forEach((t) => {
      if (t.startsWith("/*")) { if (!dropComments) { const pre = flushDecl(); if (pre) buf = pre + " "; out += ind.repeat(depth) + t.trim() + "\n"; } return; }
      if (t === "{") { const raw = flushDecl(); const sel = raw.startsWith("@") ? raw.replace(/\s*,\s*/g, ", ") : raw.replace(/\s*,\s*/g, ",\n" + ind.repeat(depth)); out += ind.repeat(depth) + sel + " {\n"; depth++; return; }
      if (t === ";") { const d = flushDecl(); if (d) out += ind.repeat(depth) + d.replace(/\s*:\s*/, ": ") + ";\n"; return; }
      if (t === "}") { const d = flushDecl(); if (d) out += ind.repeat(depth) + d.replace(/\s*:\s*/, ": ") + ";\n"; depth = Math.max(0, depth - 1); out += ind.repeat(depth) + "}\n" + (depth === 0 ? "\n" : ""); return; }
      buf += t;
    });
    const rest = flushDecl(); if (rest) out += rest + "\n";
    return out.replace(/\n{3,}/g, "\n\n").trim() + "\n";
  }
  function minify(css) {
    return tokenize(css).filter((t) => !t.startsWith("/*") || t.startsWith("/*!")).map((t) => (/^["']/.test(t) ? t : t.replace(/\s+/g, " ").replace(/\s*([:,>~()])\s*/g, "$1").replace(/\(\s*/g, "("))).join("")
      .replace(/\s*([{};])\s*/g, "$1").replace(/;}/g, "}").replace(/#([0-9a-f])\1([0-9a-f])\2([0-9a-f])\3\b/gi, "#$1$2$3").replace(/(^|[^\w.-])0(px|em|rem)(?![\w%])/g, "$10").replace(/\)and\(/g, ") and (").replace(/and\(/g, "and (").trim();
  }
  DP.register({
    id: "css", cat: "format", icon: "css", name: "CSS Formatter", short: "CSS formatting",
    desc: "Beautify minified CSS into one rule per block, or minify your stylesheet with safe shortcuts.",
    keywords: "css format beautify minify pretty stylesheet compress",
    explain: "<p>Minified CSS from a build or a third party widget is hard to read and debug. Formatting gives every rule its own block and every declaration its own line, with nested <code>@media</code> blocks indented.</p><p>Minify removes comments, spaces and the last semicolon in each block, shortens colours like <code>#ffffff</code> to <code>#fff</code>, and drops units after zero. Comments that start with <code>/*!</code> are kept, since they usually hold licences.</p>",
    example: { input: SAMPLE },
    transform: {
      input: { label: "CSS", placeholder: "Paste CSS", drop: "text" },
      outputLabel: "Result",
      options: [
        { id: "mode", type: "seg", label: "Output", choices: [["pretty", "Pretty"], ["min", "Minify"]], value: "pretty" },
        { id: "indent", type: "select", label: "Indent", choices: [["2", "2 spaces"], ["4", "4 spaces"], ["tab", "Tab"]], value: "2" },
        { id: "comments", type: "check", label: "Remove comments", value: false }
      ],
      run(src, o) {
        const out = o.mode === "min" ? minify(src) : pretty(src, o.indent === "tab" ? "\t" : " ".repeat(+o.indent), o.comments);
        const rules = (src.match(/{/g) || []).length;
        return { out, meta: `${rules} blocks · ${u.bytes(src.length)} → ${u.bytes(out.length)}` };
      }
    }
  });
})();
