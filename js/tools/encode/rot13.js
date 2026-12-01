/* ROT13 and Caesar cipher, with every shift listed for puzzles */
(function () {
  const u = DP.u;
  const shift = (s, n) => s.replace(/[a-z]/gi, (c) => { const b = c <= "Z" ? 65 : 97; return String.fromCharCode(((c.charCodeAt(0) - b + n) % 26 + 26) % 26 + b); });
  const COMMON = /\b(the|and|is|to|of|in|that|it|for|you|was|on|are|with|this|be|at|have|from|or|by|not|but|what|all|were|we|when|your|can|there|an|which|their|if|do|will|each|about|how|up|out|them|then|she|many|some|so|these|would|other|into|has|more|her|two|like|him|see|time|could|no|make|than|first|been|its|who|now|people|my|made|over|did|down|only|way|find|use|may|water|long|little|very|after|words|called|just|where|most|know|hello|world|secret|password)\b/gi;
  DP.register({
    id: "rot13", cat: "encode", icon: "rot13", name: "ROT13 & Caesar", short: "Caesar ciphers",
    desc: "Shift letters by ROT13 or any amount, and see all 25 shifts ranked by how English they look.",
    keywords: "rot13 caesar cipher shift decode puzzle ctf spoiler",
    explain: "<p>A Caesar cipher moves each letter a fixed number of places along the alphabet. ROT13 moves it 13, so doing it twice gives back the original. It hides spoilers and puzzle answers, and shows up in CTF challenges.</p><p>It is <b>not encryption</b>. The table below tries every shift and puts the one that looks most like English on top.</p>",
    example: { input: "Uryyb sebz QriCbpxrg! Guvf vf n frperg zrffntr.", opts: { n: 13 } },
    transform: {
      input: { label: "Text", placeholder: "Type text to shift" },
      outputLabel: "Shifted",
      options: [{ id: "n", type: "range", label: "Shift", min: 1, max: 25, value: 13 }],
      run(src, o) {
        const all = Array.from({ length: 25 }, (_, i) => { const t = shift(src, i + 1); return [i + 1, t, (t.match(COMMON) || []).length]; }).sort((a, b) => b[2] - a[2]);
        return {
          out: shift(src, +o.n), meta: "shift " + o.n,
          html: `<h3 class="sub-h">${DP.icon("rot13")}Every shift, most English first</h3><div class="table-wrap"><table class="t"><thead><tr><th>Shift</th><th>Words found</th><th>Text</th></tr></thead><tbody>${all.slice(0, 25).map(([n, t, s], i) => `<tr${i === 0 && s ? ' class="best-row"' : ""}><td class="n">${n}</td><td class="n">${s}</td><td>${u.esc(t.slice(0, 160))}</td></tr>`).join("")}</tbody></table></div>`
        };
      }
    }
  });
})();
