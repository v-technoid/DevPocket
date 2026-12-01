/* Morse code encoder and decoder, with a play button */
(function () {
  const M = { A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..", 0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-", 5: ".....", 6: "-....", 7: "--...", 8: "---..", 9: "----.", ".": ".-.-.-", ",": "--..--", "?": "..--..", "'": ".----.", "!": "-.-.--", "/": "-..-.", "(": "-.--.", ")": "-.--.-", "&": ".-...", ":": "---...", ";": "-.-.-.", "=": "-...-", "+": ".-.-.", "-": "-....-", _: "..--.-", '"': ".-..-.", $: "...-..-", "@": ".--.-." };
  const R = Object.fromEntries(Object.entries(M).map(([k, v]) => [v, k]));
  let ctx = null;
  function play(code) {
    try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { DP.u.toast("Sound is not available here"); return; }
    const unit = 0.07; let t = ctx.currentTime + 0.05;
    for (const ch of code) {
      if (ch === "." || ch === "-") { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 650; o.connect(g); g.connect(ctx.destination); const d = ch === "." ? unit : unit * 3; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.2, t + 0.005); g.gain.setValueAtTime(0.2, t + d - 0.005); g.gain.linearRampToValueAtTime(0, t + d); o.start(t); o.stop(t + d); t += d + unit; }
      else if (ch === " ") t += unit * 2; else if (ch === "/") t += unit * 4;
    }
  }
  DP.register({
    id: "morse", cat: "encode", icon: "morse", name: "Morse Code", short: "Morse code",
    desc: "Translate text to Morse code and back, and listen to it with the play button.",
    keywords: "morse code dot dash encode decode sos radio",
    explain: "<p>Morse code writes each letter as short and long signals: dots and dashes. Letters are separated by spaces and words by a slash.</p><p>It still turns up in ham radio, aviation beacons, accessibility switches and puzzles. Unknown characters are shown as <code>#</code> so you can spot them.</p>",
    example: { input: "SOS from DevPocket", opts: { dir: "enc" } },
    detect(s) { return /^[.\-\s/]{5,}$/.test(s) && /[.-]/.test(s) ? { score: 85, why: "Looks like Morse code", sub: "Decode it", value: { input: s, opts: { dir: "dec" } } } : null; },
    transform: {
      input: { label: "Input", placeholder: "Type text, or paste ... --- ..." },
      swap: "dir",
      options: [{ id: "dir", type: "seg", label: "Direction", choices: [["enc", "Text → Morse"], ["dec", "Morse → Text"]], value: "enc" }],
      run(src, o) {
        if (o.dir === "enc") {
          const out = src.toUpperCase().trim().split(/\s+/).map((w) => Array.from(w).map((c) => M[c] || "#").join(" ")).join(" / ");
          return { out, html: `<div class="pad"><button class="btn" type="button" data-play>${DP.icon("play")}Play the sound</button></div>`, after(el) { const b = el.querySelector("[data-play]"); if (b) b.addEventListener("click", () => play(out)); } };
        }
        const out = src.trim().split(/\s*[/|]\s*|\s{3,}/).map((w) => w.trim().split(/\s+/).map((c) => R[c] || (c ? "#" : "")).join("")).join(" ");
        return { out, html: `<div class="pad"><button class="btn" type="button" data-play>${DP.icon("play")}Play the sound</button></div>`, after(el) { const b = el.querySelector("[data-play]"); if (b) b.addEventListener("click", () => play(src)); } };
      }
    }
  });
})();
