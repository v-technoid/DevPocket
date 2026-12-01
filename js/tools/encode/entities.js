/* HTML entities: escape text for HTML, or turn &amp;-codes back into characters */
(function () {
  const u = DP.u;
  const NAMED = { "&": "amp", "<": "lt", ">": "gt", '"': "quot", "'": "#39", " ": "nbsp", "©": "copy", "®": "reg", "™": "trade", "€": "euro", "£": "pound", "₹": "#8377", "–": "ndash", "—": "mdash", "…": "hellip", "“": "ldquo", "”": "rdquo", "‘": "lsquo", "’": "rsquo", "×": "times", "÷": "divide", "°": "deg", "±": "plusmn", "→": "rarr", "←": "larr", "•": "bull" };
  DP.register({
    id: "entities", cat: "encode", icon: "entities", name: "HTML Entities", short: "HTML entities",
    desc: "Escape text so it shows safely in HTML, or decode &amp;lt; style codes back to characters.",
    keywords: "html entities escape unescape encode decode amp lt gt nbsp xss",
    explain: "<p>Some characters have special meaning in HTML. A <code>&lt;</code> starts a tag, so to show it as text you write <code>&amp;lt;</code>. These codes are called entities.</p><p>Escape user text before putting it into HTML to prevent broken pages and XSS attacks. Decode entities when you copy text out of HTML source or an email template.</p>",
    example: { input: '<p class="note">Price: ₹4,299 & free delivery — "today only"</p>', opts: { dir: "enc" } },
    detect(s) { return (s.match(/&(#\d+|#x[\da-f]+|[a-z]{2,8});/gi) || []).length >= 2 ? { score: 76, why: "Has HTML entities", sub: "Decode them into characters", value: { input: s, opts: { dir: "dec" } } } : null; },
    transform: {
      input: { label: "Input", placeholder: "Paste text or HTML" },
      swap: "dir",
      options: [
        { id: "dir", type: "seg", label: "Direction", choices: [["enc", "Escape"], ["dec", "Unescape"]], value: "enc" },
        { id: "named", type: "check", label: "Use names like &copy;", value: true },
        { id: "all", type: "check", label: "Escape every non ASCII character", value: false }
      ],
      run(src, o) {
        if (o.dir === "dec") {
          const doc = new DOMParser().parseFromString("<!doctype html><body>" + src.replace(/</g, "&lt;"), "text/html");
          return { out: doc.body.textContent };
        }
        let n = 0;
        const out = Array.from(src).map((ch) => {
          const basic = /[&<>"']/.test(ch);
          if (basic || (o.named && NAMED[ch]) || (o.all && ch.codePointAt(0) > 126)) { n++; const nm = NAMED[ch]; return nm && (o.named || basic) ? "&" + nm + ";" : "&#" + ch.codePointAt(0) + ";"; }
          return ch;
        }).join("");
        return { out, meta: n + (n === 1 ? " character escaped" : " characters escaped") };
      }
    }
  });
})();
