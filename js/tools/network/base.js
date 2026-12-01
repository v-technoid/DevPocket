/* Number base converter with BigInt support, bit sizes and two's complement */
(function () {
  const u = DP.u;
  const group = (s, n, sep) => s.replace(new RegExp(`\\B(?=(.{${n}})+(?!.))`, "g"), sep);
  function parseBig(s, base) {
    s = s.trim().replace(/[_\s,]/g, "").toLowerCase();
    let neg = false; if (s.startsWith("-")) { neg = true; s = s.slice(1); }
    let b = base;
    if (base === "auto") { if (/^0x/.test(s)) { b = 16; s = s.slice(2); } else if (/^0b/.test(s)) { b = 2; s = s.slice(2); } else if (/^0o/.test(s)) { b = 8; s = s.slice(2); } else b = 10; }
    else b = +b;
    const digits = "0123456789abcdefghijklmnopqrstuvwxyz".slice(0, b);
    if (!s || [...s].some((c) => !digits.includes(c))) throw new Error(`“${s || "empty"}” is not a valid base ${b} number`);
    let v = 0n; for (const c of s) v = v * BigInt(b) + BigInt(digits.indexOf(c));
    return { v: neg ? -v : v, b };
  }
  DP.register({
    id: "number-base", cat: "network", icon: "base", name: "Number Base Converter", short: "number bases",
    desc: "Convert between decimal, hex, binary, octal and base 36, with bit length and two's complement.",
    keywords: "binary hex hexadecimal octal decimal base convert bits bytes twos complement bigint",
    explain: "<p>Computers think in binary. Hex is a short way to write binary: each hex digit is exactly four bits, so <code>0xFF</code> is <code>1111 1111</code>, or 255.</p><p>Type a number with <code>0x</code>, <code>0b</code> or <code>0o</code> in front, or pick the base. Very large numbers work too. For negative numbers you also get the two's complement form that C, Java and network protocols use.</p>",
    example: "0xC0FFEE",
    detect(s) { return /^0x[0-9a-f]+$/i.test(s) || /^0b[01]+$/i.test(s) || /^0o[0-7]+$/i.test(s) ? { score: 85, why: "A number with a base prefix", sub: "Convert it to every base" } : null; },
    transform: {
      input: { label: "Number", placeholder: "255, 0xFF, 0b1111 or 0o377", size: "tiny" },
      layout: "stack", outputLabel: "Every base",
      options: [{ id: "base", type: "select", label: "Input base", choices: [["auto", "Detect from prefix"], ["10", "Decimal"], ["16", "Hex"], ["2", "Binary"], ["8", "Octal"], ["36", "Base 36"]], value: "auto" }],
      run(src, o) {
        let r;
        try { r = parseBig(src, o.base); } catch (e) { return { msg: { t: "bad", text: e.message + "." } }; }
        const v = r.v, neg = v < 0n, a = neg ? -v : v;
        const bits = a === 0n ? 1 : a.toString(2).length;
        const rows = [
          { k: "Decimal", v: v.toString(), sub: a > 999n ? group(v.toString(), 3, ",") : "" },
          { k: "Hex", v: (neg ? "-" : "") + "0x" + a.toString(16).toUpperCase(), sub: group(a.toString(16).toUpperCase(), 2, " ") },
          { k: "Binary", v: (neg ? "-" : "") + "0b" + a.toString(2), sub: group(a.toString(2).padStart(Math.ceil(bits / 4) * 4, "0"), 4, " ") },
          { k: "Octal", v: (neg ? "-" : "") + "0o" + a.toString(8) }, { k: "Base 36", v: (neg ? "-" : "") + a.toString(36) },
          { k: "Size", v: `${bits} bits · ${Math.ceil(bits / 8)} bytes`, sub: bits <= 8 ? "Fits in a byte" : bits <= 16 ? "Fits in 16 bits" : bits <= 32 ? "Fits in 32 bits" : bits <= 53 ? "Fits in a JavaScript number exactly" : bits <= 64 ? "Needs 64 bits. Use BigInt in JavaScript" : "Bigger than 64 bits", copy: false }
        ];
        if (neg) [8, 16, 32, 64].forEach((w) => { if (bits < w) { const tc = (1n << BigInt(w)) + v; rows.push({ k: `${w} bit two's complement`, v: "0x" + tc.toString(16).toUpperCase().padStart(w / 4, "0"), sub: group(tc.toString(2).padStart(w, "0"), 4, " ") }); } });
        if (!neg && a >= 32n && a <= 0x10FFFFn) { const ch = String.fromCodePoint(Number(a)); rows.push({ k: "Character", v: ch, sub: `U+${a.toString(16).toUpperCase().padStart(4, "0")}${a < 128n ? " · ASCII" : ""}` }); }
        if (!neg && bits <= 32 && a > 0xFFFFFFn) rows.push({ k: "As IPv4", v: [24, 16, 8, 0].map((s) => Number((a >> BigInt(s)) & 255n)).join("."), copy: true });
        return { rows, meta: "Read as base " + r.b };
      }
    }
  });
})();
