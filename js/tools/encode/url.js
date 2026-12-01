/* URL encode and decode, plus a breakdown of any link into its parts */
(function () {
  const u = DP.u;
  const decodeSafe = (s) => { try { return decodeURIComponent(s); } catch (e) { return s; } };
  DP.register({
    id: "url", cat: "encode", icon: "url", name: "URL Encoder", short: "URL encoding",
    desc: "Encode and decode URL text, and break any link into host, path and a table of query parameters.",
    keywords: "url encode decode percent query string params parse uri link utm",
    explain: "<p>URLs can only carry a small set of characters. Spaces, &amp;, ? and non English letters must be written as <code>%</code> codes, so a space becomes <code>%20</code>.</p><p>Use encode when you put user input into a query string. Use decode to read messy tracking links. Paste a full URL to see every query parameter in a table.</p>",
    example: { input: "https://shop.acme.dev/search?q=wireless%20keyboard&category=electronics%2Faccessories&sort=price_asc&utm_source=newsletter&city=Coimbatore#results" },
    detect(s) {
      if (/^https?:\/\/\S+$/i.test(s)) return { score: 84, why: "A web link", sub: "See its parts and query parameters" };
      if (/%[0-9a-f]{2}/i.test(s) && !/\s{2,}/.test(s)) return { score: 82, why: "Has % encoded characters", sub: "Decode it into readable text" };
      return null;
    },
    transform: {
      input: { label: "URL or text", placeholder: "Paste a URL or any text", size: "short" },
      layout: "stack", outputLabel: "Results",
      options: [{ id: "plus", type: "check", label: "Treat + as a space when decoding", value: true }],
      run(src, o) {
        let dec = null;
        try { dec = decodeURIComponent(o.plus ? src.replace(/\+/g, " ") : src); } catch (e) {}
        const rows = [
          { k: "Decoded", v: dec == null ? "" : dec, html: dec == null ? '<span class="ph">Has a broken % sequence, so it cannot be decoded</span>' : null },
          { k: "Encoded value", v: encodeURIComponent(src), sub: "For a single query value. Encodes / ? & = too." },
          { k: "Encoded URL", v: encodeURI(src), sub: "For a whole link. Keeps : / ? & =." }
        ];
        let html = "", url = null;
        try { url = new URL(src.trim()); } catch (e) {}
        if (url && /^(https?|ftp|wss?):$/.test(url.protocol)) {
          const params = Array.from(url.searchParams.entries());
          const parts = [["Protocol", url.protocol.replace(":", "")], ["Host", url.hostname], ["Port", url.port || "default"], ["Path", decodeSafe(url.pathname)], ["Fragment", url.hash ? decodeSafe(url.hash.slice(1)) : "none"], ["Origin", url.origin]];
          html = `<h3 class="sub-h">${DP.icon("url")}Link parts</h3><div class="kv">${parts.map(([k, v]) => `<div class="k">${k}</div><div class="v mono">${u.esc(v)}</div>`).join("")}</div>` +
            (params.length ? `<h3 class="sub-h">${DP.icon("yaml")}${params.length} query ${params.length === 1 ? "parameter" : "parameters"}</h3><div class="table-wrap"><table class="t"><thead><tr><th>#</th><th>Key</th><th>Value, decoded</th></tr></thead><tbody>${params.map(([k, v], i) => `<tr><td class="n">${i + 1}</td><td>${u.esc(k)}${/^utm_|^fbclid$|^gclid$/.test(k) ? ' <span class="pill neutral sm">tracking</span>' : ""}</td><td>${u.esc(v)}</td></tr>`).join("")}</tbody></table></div>` : "");
          const tracking = params.filter(([k]) => /^utm_|^fbclid$|^gclid$|^mc_/.test(k));
          if (tracking.length) {
            const clean = new URL(url.href); tracking.forEach(([k]) => clean.searchParams.delete(k));
            rows.push({ k: "Without tracking", v: clean.href, sub: `Removed ${tracking.length} tracking ${tracking.length === 1 ? "parameter" : "parameters"}` });
          }
        }
        return { rows, html, copy: dec || encodeURIComponent(src) };
      }
    }
  });
})();
