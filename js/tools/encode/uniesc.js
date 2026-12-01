/* Unicode escapes: \uXXXX, \u{...}, U+, &#x;, CSS and Python styles */
(function () {
  const STY = {
    js: ["JavaScript, JSON, Java", (cp) => (cp > 0xffff ? String.fromCodePoint(cp).split("").map((c) => "\\u" + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")).join("") : "\\u" + cp.toString(16).toUpperCase().padStart(4, "0"))],
    es6: ["Modern JS, Rust, Swift", (cp) => "\\u{" + cp.toString(16).toUpperCase() + "}"],
    py: ["Python, C", (cp) => (cp > 0xffff ? "\\U" + cp.toString(16).toUpperCase().padStart(8, "0") : "\\u" + cp.toString(16).toUpperCase().padStart(4, "0"))],
    html: ["HTML entity", (cp) => "&#x" + cp.toString(16).toUpperCase() + ";"],
    css: ["CSS content", (cp) => "\\" + cp.toString(16).toUpperCase() + " "],
    uplus: ["U+ notation", (cp) => "U+" + cp.toString(16).toUpperCase().padStart(4, "0") + " "]
  };
  function decode(s) {
    return s
      .replace(/\\u([dD][89abAB][0-9a-fA-F]{2})\\u([dD][c-fC-F][0-9a-fA-F]{2})/g, (m, a, b) => String.fromCharCode(parseInt(a, 16), parseInt(b, 16)))
      .replace(/\\u\{([0-9a-fA-F]{1,6})\}/g, (m, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/\\U([0-9a-fA-F]{8})/g, (m, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/\\u([0-9a-fA-F]{4})/g, (m, h) => String.fromCharCode(parseInt(h, 16)))
      .replace(/&#x([0-9a-fA-F]+);/g, (m, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(+d))
      .replace(/U\+([0-9a-fA-F]{4,6})\s?/g, (m, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/\\([0-9a-fA-F]{2,6})\s?/g, (m, h) => String.fromCodePoint(parseInt(h, 16)));
  }
  DP.register({
    id: "unicode-escape", cat: "encode", icon: "uniesc", name: "Unicode Escape", short: "Unicode escapes",
    desc: "Turn text into \\u escapes for JavaScript, Python, CSS or HTML, and decode escaped strings back.",
    keywords: "unicode escape unescape \\u utf16 emoji code point python css html entity",
    explain: "<p>Logs, JSON files and source code often store non English text as escapes like <code>\\u0BB5</code> or <code>\\uD83D\\uDE80</code>. They are safe in any file but impossible to read.</p><p>Decode them to see the real text, or escape text before putting it in a file or system that only accepts ASCII. Each language has its own style, so pick the one you are writing for.</p>",
    example: { input: "வணக்கம் DevPocket 🚀", opts: { dir: "enc", style: "js" } },
    detect(s) { return (s.match(/\\u[0-9a-fA-F]{4}|\\u\{[0-9a-fA-F]+\}/g) || []).length >= 2 ? { score: 84, why: "Has \\u escapes", sub: "Decode them to readable text", value: { input: s, opts: { dir: "dec" } } } : null; },
    transform: {
      input: { label: "Input", placeholder: "Type text, or paste \\u0048\\u0069" },
      swap: "dir",
      options: [
        { id: "dir", type: "seg", label: "Direction", choices: [["enc", "Escape"], ["dec", "Unescape"]], value: "enc" },
        { id: "style", type: "select", label: "Style", choices: Object.keys(STY).map((k) => [k, STY[k][0]]), value: "js" },
        { id: "ascii", type: "check", label: "Keep plain English as is", value: true }
      ],
      run(src, o) {
        if (o.dir === "dec") return { out: decode(src) };
        let n = 0;
        const out = Array.from(src).map((ch) => { const cp = ch.codePointAt(0); if (o.ascii && cp >= 32 && cp < 127) return ch; n++; return STY[o.style][1](cp); }).join("");
        return { out: out.replace(/ $/, ""), meta: n + " characters escaped" };
      }
    }
  });
})();
