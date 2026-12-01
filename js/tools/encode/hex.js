/* Hex and text, both directions, with a classic hex dump view */
(function () {
  const u = DP.u;
  const parseHex = (s) => { const clean = s.replace(/0x|\\x|%|[\s,:;\-{}\[\]]/gi, ""); if (!/^[0-9a-f]*$/i.test(clean)) throw new Error("Only 0 to 9 and A to F are allowed"); if (clean.length % 2) throw new Error("Hex needs an even number of digits, two per byte"); return new Uint8Array(clean.match(/../g) ? clean.match(/../g).map((h) => parseInt(h, 16)) : []); };
  function dump(bytes) {
    const rows = [];
    for (let i = 0; i < Math.min(bytes.length, 4096); i += 16) {
      const chunk = Array.from(bytes.slice(i, i + 16));
      const hex = chunk.map((b) => b.toString(16).padStart(2, "0")).join(" ");
      rows.push(`${i.toString(16).padStart(8, "0")}  ${hex.slice(0, 23).padEnd(23)}  ${hex.slice(24).padEnd(23)}  |${chunk.map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : ".")).join("")}|`);
    }
    return rows.join("\n");
  }
  DP.register({
    id: "hex", cat: "encode", icon: "hex", name: "Hex ⇄ Text", short: "hexadecimal",
    desc: "Convert text to hex bytes and back, in plain, spaced, 0x or \\x styles, with a hex dump view.",
    keywords: "hex hexadecimal bytes text ascii utf8 convert dump xxd",
    explain: "<p>Hex shows each byte as two characters from 0 to F, so <code>Hi</code> becomes <code>48 69</code>. You see it in packet captures, binary file headers, colour codes, serial port logs and escaped strings in code.</p><p>Text is turned into UTF-8 bytes first, so Tamil, Hindi and emoji become several bytes each. Decoding accepts spaces, colons, <code>0x</code> and <code>\\x</code> prefixes in any mix.</p>",
    example: { input: "Hello, DevPocket! வணக்கம்", opts: { dir: "enc" } },
    detect(s) { const c = s.replace(/0x|\\x|[\s:]/gi, ""); return /^([0-9a-f]{2}[\s:]){3,}[0-9a-f]{2}$/i.test(s) || (/^(\\x[0-9a-f]{2}){3,}$/i.test(s)) ? { score: 80, why: "Looks like hex bytes", sub: "Decode them to text", value: { input: s, opts: { dir: "dec" } } } : c.length > 64 && /^[0-9a-f]+$/i.test(c) && c.length % 2 === 0 && !/^[0-9a-f]{32}$|^[0-9a-f]{40}$|^[0-9a-f]{64}$/i.test(c) ? { score: 50, why: "A long hex string", sub: "Decode it to text", value: { input: s, opts: { dir: "dec" } } } : null; },
    transform: {
      input: { label: "Input", placeholder: "Type text, or paste hex like 48 65 6c 6c 6f", drop: "text" },
      swap: "dir",
      options: [
        { id: "dir", type: "seg", label: "Direction", choices: [["enc", "Text → Hex"], ["dec", "Hex → Text"]], value: "enc" },
        { id: "style", type: "select", label: "Style", choices: [["space", "48 65 6c"], ["plain", "48656c"], ["0x", "0x48, 0x65"], ["esc", "\\x48\\x65"], ["colon", "48:65:6c"]], value: "space" },
        { id: "upper", type: "check", label: "Uppercase", value: false }
      ],
      run(src, o) {
        let bytes;
        if (o.dir === "dec") { try { bytes = parseHex(src); } catch (e) { return { msg: { t: "bad", text: e.message + "." } }; } }
        else bytes = u.enc.encode(src);
        let hx = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"));
        if (o.upper) hx = hx.map((h) => h.toUpperCase());
        const styled = { space: hx.join(" "), plain: hx.join(""), "0x": hx.map((h) => "0x" + h).join(", "), esc: hx.map((h) => "\\x" + h).join(""), colon: hx.join(":") }[o.style];
        const text = new TextDecoder("utf-8").decode(bytes);
        return {
          out: o.dir === "enc" ? styled : text, meta: bytes.length + " bytes",
          html: `<h3 class="sub-h">${DP.icon("hex")}Hex dump</h3><pre class="code-out inline-out nowrap">${u.esc(dump(bytes)) || '<span class="ph">empty</span>'}</pre>`,
          msg: o.dir === "dec" && /\uFFFD/.test(text) ? { t: "warn", text: "Some bytes are not valid UTF-8 text, so they show as replacement marks. The hex dump below shows every byte." } : null
        };
      }
    }
  });
})();
