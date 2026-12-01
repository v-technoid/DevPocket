/* Text and binary, both directions */
(function () {
  const u = DP.u;
  DP.register({
    id: "binary-text", cat: "encode", icon: "bintext", name: "Text ⇄ Binary", short: "binary text",
    desc: "Turn text into 8 bit binary groups and back. Every script works, since text is encoded as UTF-8 first.",
    keywords: "binary text convert bits bytes 01 ascii utf8",
    explain: "<p>Computers store every character as bytes, and every byte is 8 bits of 0s and 1s. The letter <code>A</code> is <code>01000001</code>.</p><p>Useful for teaching, puzzles, CTF challenges and checking bit flags. Characters outside English take 2 to 4 bytes, so they turn into 16 to 32 bits.</p>",
    example: { input: "Hi DevPocket", opts: { dir: "enc" } },
    detect(s) { return /^([01]{8}\s*){2,}$/.test(s.trim()) ? { score: 86, why: "Looks like binary bytes", sub: "Decode them to text", value: { input: s, opts: { dir: "dec" } } } : null; },
    transform: {
      input: { label: "Input", placeholder: "Type text, or paste 01001000 01101001" },
      swap: "dir",
      options: [
        { id: "dir", type: "seg", label: "Direction", choices: [["enc", "Text → Binary"], ["dec", "Binary → Text"]], value: "enc" },
        { id: "sep", type: "select", label: "Separator", choices: [[" ", "Space"], ["", "None"], ["\n", "New line"]], value: " " }
      ],
      run(src, o) {
        if (o.dir === "enc") { const b = u.enc.encode(src); return { out: Array.from(b, (x) => x.toString(2).padStart(8, "0")).join(o.sep), meta: `${b.length} bytes · ${b.length * 8} bits` }; }
        const bits = src.replace(/[^01]/g, "");
        if (!bits) return { msg: { t: "bad", text: "Paste 0s and 1s." } };
        if (bits.length % 8) return { msg: { t: "bad", text: `That is ${bits.length} bits. Binary text needs a multiple of 8, one byte per group.` } };
        const bytes = new Uint8Array(bits.match(/.{8}/g).map((g) => parseInt(g, 2)));
        return { out: new TextDecoder("utf-8").decode(bytes), meta: bytes.length + " bytes" };
      }
    }
  });
})();
