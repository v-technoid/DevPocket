/* Punycode and internationalised domain names (RFC 3492) */
(function () {
  const u = DP.u;
  const base = 36, tMin = 1, tMax = 26, skew = 38, damp = 700, initBias = 72, initN = 128;
  const adapt = (delta, num, first) => { let k = 0; delta = first ? Math.floor(delta / damp) : delta >> 1; delta += Math.floor(delta / num); for (; delta > ((base - tMin) * tMax) >> 1; k += base) delta = Math.floor(delta / (base - tMin)); return Math.floor(k + ((base - tMin + 1) * delta) / (delta + skew)); };
  const digit = (d) => String.fromCharCode(d + 22 + 75 * (d < 26));
  function encode(input) {
    const cps = Array.from(input).map((c) => c.codePointAt(0));
    let n = initN, delta = 0, bias = initBias, out = cps.filter((c) => c < 128).map((c) => String.fromCharCode(c)).join("");
    let h = out.length; const b = h; if (b) out += "-";
    while (h < cps.length) {
      const m = Math.min(...cps.filter((c) => c >= n)); delta += (m - n) * (h + 1); n = m;
      for (const c of cps) {
        if (c < n) delta++;
        if (c === n) { let q = delta; for (let k = base; ; k += base) { const t = k <= bias ? tMin : k >= bias + tMax ? tMax : k - bias; if (q < t) break; out += digit(t + ((q - t) % (base - t))); q = Math.floor((q - t) / (base - t)); } out += digit(q); bias = adapt(delta, h + 1, h === b); delta = 0; h++; }
      }
      delta++; n++;
    }
    return out;
  }
  function decode(input) {
    const out = []; let n = initN, i = 0, bias = initBias;
    let b = input.lastIndexOf("-"); if (b < 0) b = 0;
    for (let j = 0; j < b; j++) out.push(input.charCodeAt(j));
    for (let idx = b > 0 ? b + 1 : 0; idx < input.length;) {
      const oldi = i; let w = 1;
      for (let k = base; ; k += base) {
        if (idx >= input.length) throw new Error("Bad punycode");
        const c = input.charCodeAt(idx++); const d = c - 48 < 10 ? c - 22 : c - 65 < 26 ? c - 65 : c - 97 < 26 ? c - 97 : base;
        if (d >= base) throw new Error("Bad punycode");
        i += d * w; const t = k <= bias ? tMin : k >= bias + tMax ? tMax : k - bias; if (d < t) break; w *= base - t;
      }
      bias = adapt(i - oldi, out.length + 1, oldi === 0); n += Math.floor(i / (out.length + 1)); i %= out.length + 1; out.splice(i++, 0, n);
    }
    return String.fromCodePoint(...out);
  }
  const toAscii = (d) => d.split(".").map((l) => (/[^\x00-\x7F]/.test(l) ? "xn--" + encode(l.toLowerCase()) : l)).join(".");
  const toUni = (d) => d.split(".").map((l) => (/^xn--/i.test(l) ? decode(l.slice(4).toLowerCase()) : l)).join(".");
  DP.register({
    id: "punycode", cat: "encode", icon: "punycode", name: "Punycode & IDN", short: "Punycode",
    desc: "Convert international domain names like भारत.example to xn-- form and back, and spot look alike domains.",
    keywords: "punycode idn domain xn-- international unicode dns homograph",
    explain: "<p>DNS only allows English letters, digits and hyphens. Domains in other scripts, like <code>मराठी.भारत</code>, are stored in a form called Punycode that starts with <code>xn--</code>.</p><p>Convert both ways when you configure DNS, TLS certificates or email for international domains. Mixed scripts in one label can mean a phishing look alike, so those are flagged.</p>",
    example: { input: "मराठी.भारत\nbücher.de\nxn--80ak6aa92e.com", opts: {} },
    detect(s) { return /(^|\.)xn--[a-z0-9-]+/i.test(s) ? { score: 86, why: "A Punycode domain", sub: "See the real name" } : null; },
    transform: {
      input: { label: "Domains", placeholder: "One domain per line, in either form", size: "short" },
      layout: "stack", outputLabel: "Converted",
      run(src) {
        const lines = src.split("\n").map((l) => l.trim()).filter(Boolean);
        const rows = []; let flagged = 0;
        lines.forEach((l) => {
          try {
            const host = l.replace(/^https?:\/\//, "").split(/[/?#]/)[0];
            const asc = toAscii(host), uni = toUni(asc);
            const mixed = uni.split(".").some((lab) => (/\p{Script=Latin}/u.test(lab) && /\p{Script=Cyrillic}|\p{Script=Greek}/u.test(lab)) || /^[\u0430\u0435\u043E\u0440\u0441\u0443\u0445\u0456\u0458\u0455\u0501\u04BB\u04CF\u051B\u051D-]+$/u.test(lab));
            if (mixed) flagged++;
            rows.push({ k: uni, v: asc, sub: mixed ? "Uses Cyrillic or Greek letters that look like English ones. Often a fake of a real brand." : asc === uni ? "Plain ASCII, no conversion needed" : "Unicode name on the left, DNS form on the right", cls: mixed ? "warn-row" : "" });
          } catch (e) { rows.push({ k: l, v: "Not valid Punycode", copy: false }); }
        });
        return { rows, copy: rows.map((r) => r.v).join("\n"), msg: flagged ? { t: "bad", text: `${flagged} ${flagged === 1 ? "domain mixes" : "domains mix"} scripts. Check carefully before you trust ${flagged === 1 ? "it" : "them"}.` } : null };
      }
    }
  });
})();
