/* Slug generator for URLs, file names and IDs */
(function () {
  const u = DP.u;
  const MAP = { "&": " and ", "@": " at ", "%": " percent ", "+": " plus ", "₹": " rupees ", "$": " dollars ", "€": " euros ", "ß": "ss", "æ": "ae", "ø": "o", "œ": "oe", "đ": "d", "ł": "l" };
  function slug(s, o) {
    let t = s;
    if (o.words) t = t.replace(/[&@%+₹$€]/g, (c) => MAP[c]);
    t = t.normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[ßæøœđł]/gi, (c) => MAP[c.toLowerCase()] || c);
    if (o.ascii) t = t.replace(/[^\x00-\x7F]/g, " ");
    t = t.replace(/['’]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    if (o.lower) t = t.toLowerCase();
    let out = t.split(/\s+/).filter(Boolean).join(o.sep);
    if (o.max > 0 && out.length > o.max) { out = out.slice(0, o.max); const cut = out.lastIndexOf(o.sep); if (cut > o.max * 0.6) out = out.slice(0, cut); }
    return out;
  }
  DP.register({
    id: "slug", cat: "text", icon: "slug", name: "Slug Generator", short: "slugs",
    desc: "Turn titles into clean URL slugs, file names and IDs. Accents, emoji and symbols are handled.",
    keywords: "slug url seo permalink filename kebab title clean",
    explain: "<p>A slug is the readable part of a URL, like <code>offline-dev-tools-for-india</code> in a blog link. Good slugs are lowercase, use dashes, and drop punctuation and accents.</p><p>Paste one title per line. Use underscores for file names, or limit the length so URLs stay short in search results.</p>",
    example: "10 Offline Dev Tools You'll Actually Use — Café Edition!\nWhy Chennai & Coimbatore teams love DevPocket 🚀\nÜber-fast JSON formatting (100% private)",
    transform: {
      input: { label: "Titles", placeholder: "One title per line", size: "short" },
      outputLabel: "Slugs",
      options: [
        { id: "sep", type: "seg", label: "Separator", choices: [["-", "dash"], ["_", "underscore"], [".", "dot"]], value: "-" },
        { id: "lower", type: "check", label: "Lowercase", value: true },
        { id: "ascii", type: "check", label: "English letters only", value: true },
        { id: "words", type: "check", label: "Spell out & @ %", value: true },
        { id: "max", type: "number", label: "Max length", value: 60, min: 0, max: 200 }
      ],
      run(src, o) {
        const lines = src.split("\n").filter((l) => l.trim());
        const out = lines.map((l) => slug(l, o));
        return { out: out.join("\n"), rows: out.length === 1 ? [{ k: "URL path", v: "/blog/" + out[0] }, { k: "File name", v: slug(lines[0], Object.assign({}, o, { sep: "_" })) + ".md" }] : undefined, meta: lines.length + (lines.length === 1 ? " slug" : " slugs") };
      }
    }
  });
})();
