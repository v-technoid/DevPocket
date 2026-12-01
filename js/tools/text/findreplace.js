/* Find and replace with plain text or regex, several rules at once */
(function () {
  const u = DP.u;
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  DP.register({
    id: "find-replace", cat: "text", icon: "findreplace", name: "Find & Replace", short: "find and replace",
    desc: "Replace text with plain words or regex, run several rules in one go, and see how many changed.",
    keywords: "find replace search substitute bulk regex rename text",
    explain: "<p>Renaming a field in a big JSON sample, swapping an old domain for a new one in a config, or cleaning a CSV export are all quick find and replace jobs.</p><p>Write rules as <code>old =&gt; new</code> and separate several with a semicolon, like <code>http =&gt; https; staging. =&gt;</code>. They run in order. Turn on regex for patterns, and use <code>$1</code> in the replacement for captured groups.</p>",
    example: { input: "API_URL=http://staging.acme.dev/api\nCDN=http://staging-cdn.acme.dev\nAUTH=http://staging.acme.dev/auth\nDEBUG=true", opts: { rules: "http:// => https://; staging-cdn => cdn; staging. => ; DEBUG=true => DEBUG=false", regex: false, cs: true, word: false } },
    transform: {
      input: { label: "Text", placeholder: "Paste text", drop: "text" },
      outputLabel: "Result",
      options: [
        { id: "rules", type: "text", label: "Rules", value: "old => new", placeholder: "old => new; other => replacement", wide: true, mono: true },
        { id: "regex", type: "check", label: "Regex", value: false },
        { id: "cs", type: "check", label: "Match case", value: true },
        { id: "word", type: "check", label: "Whole words", value: false }
      ],
      run(src, o) {
        const rules = String(o.rules || "").split(/\n|;\s*(?=[^;]*=>)/).map((l) => l.split("=>")).filter((p) => p.length === 2 && p[0].trim() !== "").map(([a, b]) => [a.trim(), b.trim()]);
        if (!rules.length) return { out: src, msg: { t: "info", text: "Add rules like old => new above." } };
        let out = src; const counts = [];
        for (const [a, b] of rules) {
          let re;
          try { re = new RegExp((o.word ? "\\b" : "") + (o.regex ? a : escRe(a)) + (o.word ? "\\b" : ""), "g" + (o.cs ? "" : "i")); }
          catch (e) { return { msg: { t: "bad", text: `“${a}” is not a valid regex: ${e.message}` } }; }
          const n = (out.match(re) || []).length; counts.push([a, b, n]);
          out = out.replace(re, o.regex ? b : b.replace(/\$/g, "$$$$"));
        }
        const total = counts.reduce((s, c) => s + c[2], 0);
        return { out, meta: total + (total === 1 ? " replacement" : " replacements"), html: `<h3 class="sub-h">${DP.icon("findreplace")}Rules</h3><div class="table-wrap"><table class="t"><thead><tr><th>Find</th><th>Replace with</th><th>Changed</th></tr></thead><tbody>${counts.map(([a, b, n]) => `<tr><td>${u.esc(a)}</td><td>${u.esc(b) || '<span class="ph">nothing</span>'}</td><td class="n">${n}</td></tr>`).join("")}</tbody></table></div>` };
      }
    }
  });
})();
