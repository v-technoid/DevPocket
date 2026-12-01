/* Word and character counter with reading time and most used words */
(function () {
  const u = DP.u;
  const STOP = new Set("the a an and or but of to in on at for with is are was were be been it this that as by from not your you we our they their i he she his her its can will just so if then than into about".split(" "));
  DP.register({
    id: "counter", cat: "text", icon: "counter", name: "Word Counter", short: "counting text",
    desc: "Count characters, words, lines and bytes, with reading time, tweet and SMS limits, and top words.",
    keywords: "word count character count length bytes lines reading time sms tweet seo meta",
    explain: "<p>Many fields have limits: a page title should stay under about 60 characters, a meta description under 160, an SMS segment is 160 plain characters or 70 with Unicode, and database columns limit bytes, not characters.</p><p>Paste text to see every count at once. Bytes are measured in UTF-8, which is what most databases and APIs use.</p>",
    example: "DevPocket keeps every small developer tool in one tab. It works offline, so you can format JSON on a flight, decode a token behind a broken VPN, or test a regex at a client site with no Wi-Fi.\n\nNothing is uploaded. Your tokens, logs and configs stay on your own machine.",
    transform: {
      input: { label: "Text", placeholder: "Paste or type text", drop: "text" },
      outputLabel: "Counts", slow: true,
      run(src) {
        const chars = Array.from(src).length, noSpace = Array.from(src.replace(/\s/g, "")).length;
        const words = (src.match(/[\p{L}\p{N}'’-]+/gu) || []);
        const sentences = (src.match(/[^.!?।]+[.!?।]+/g) || []).length || (src.trim() ? 1 : 0);
        const paras = src.split(/\n\s*\n/).filter((p) => p.trim()).length;
        const bytes = u.enc.encode(src).length;
        const unicode = /[^\x00-\x7F]/.test(src);
        const sms = Math.ceil(chars / (unicode ? (chars > 70 ? 67 : 70) : chars > 160 ? 153 : 160)) || 0;
        const mins = (n, wpm) => { const m = n / wpm; return m < 1 ? Math.max(1, Math.round(m * 60)) + " sec" : Math.round(m * 10) / 10 + " min"; };
        const freq = {}; words.forEach((w) => { const k = w.toLowerCase(); if (k.length > 2 && !STOP.has(k)) freq[k] = (freq[k] || 0) + 1; });
        const top = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 10);
        const max = top.length ? top[0][1] : 1;
        const lim = (n, l) => (n <= l ? `<span class="pill ok sm">fits ${l}</span>` : `<span class="pill bad sm">${n - l} over ${l}</span>`);
        return {
          rows: [
            { k: "Characters", v: String(chars), sub: `${noSpace} without spaces` },
            { k: "Words", v: String(words.length) },
            { k: "Sentences", v: String(sentences) }, { k: "Paragraphs", v: String(paras) },
            { k: "Lines", v: String(src.split("\n").length) },
            { k: "Bytes, UTF-8", v: String(bytes), sub: unicode ? "Has non English characters, which use 2 to 4 bytes each" : "Plain ASCII, 1 byte per character" },
            { k: "Reading time", v: mins(words.length, 230), sub: "Speaking time " + mins(words.length, 140), copy: false },
            { k: "Limits", html: `${lim(chars, 60)} title ${lim(chars, 160)} meta ${lim(chars, 280)} post`, v: "", copy: false },
            { k: "SMS", v: sms + (sms === 1 ? " segment" : " segments"), sub: unicode ? "Unicode SMS, 70 characters per segment" : "Plain SMS, 160 characters per segment", copy: false }
          ],
          html: top.length ? `<h3 class="sub-h">${DP.icon("counter")}Most used words</h3><div class="bars">${top.map(([w, n]) => `<div class="bar-row"><span class="mono">${u.esc(w)}</span><span class="bar"><i style="width:${(n / max) * 100}%"></i></span><span class="n mono">${n}</span></div>`).join("")}</div>` : "",
          copy: String(words.length)
        };
      }
    }
  });
})();
