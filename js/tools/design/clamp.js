/* Fluid type and spacing with CSS clamp() */
(function () {
  const u = DP.u;
  const r = (n) => +n.toFixed(4);
  DP.register({
    id: "clamp", cat: "design", icon: "clamp", name: "Fluid Size (clamp)", short: "fluid sizes",
    desc: "Make font sizes and spacing that grow smoothly between phone and desktop with one CSS clamp() line.",
    keywords: "clamp fluid typography responsive font size css viewport vw rem",
    explain: "<p>Instead of jumping font sizes at breakpoints, <code>clamp(min, preferred, max)</code> grows a size smoothly with the screen width and stops at both ends.</p><p>Set the size you want on a small phone and on a wide desktop, plus the screen widths where those should apply. The middle value mixes <code>rem</code> and <code>vw</code> so text still grows when people zoom, which keeps it accessible.</p>",
    example: { opts: { minSize: 28, maxSize: 56, minVw: 360, maxVw: 1280, base: 16 } },
    transform: {
      input: false, outputLabel: "CSS",
      options: [
        { id: "minSize", type: "number", label: "Smallest px", value: 18, min: 1, max: 400 },
        { id: "maxSize", type: "number", label: "Largest px", value: 24, min: 1, max: 400 },
        { id: "minVw", type: "number", label: "From screen px", value: 360, min: 200, max: 4000 },
        { id: "maxVw", type: "number", label: "To screen px", value: 1280, min: 200, max: 4000 },
        { id: "base", type: "number", label: "1rem = px", value: 16, min: 1, max: 40 }
      ],
      run(_, o) {
        const a = +o.minSize, b = +o.maxSize, v1 = +o.minVw, v2 = +o.maxVw, base = +o.base || 16;
        if (v2 <= v1) return { msg: { t: "bad", text: "The second screen width must be bigger than the first." } };
        const slope = (b - a) / (v2 - v1), inter = a - slope * v1;
        const lo = Math.min(a, b), hi = Math.max(a, b);
        const fn = `clamp(${r(lo / base)}rem, ${r(inter / base)}rem + ${r(slope * 100)}vw, ${r(hi / base)}rem)`;
        const at = (w) => Math.min(hi, Math.max(lo, inter + slope * w));
        const widths = [320, 360, 414, 768, 1024, 1280, 1440, 1920];
        return {
          out: `font-size: ${fn};`, copy: fn,
          rows: [{ k: "Value only", v: fn }, { k: "Tailwind", v: `text-[${fn.replace(/\s+/g, "_")}]` }, { k: "As a variable", v: `--step-1: ${fn};` }],
          html: `<h3 class="sub-h">${DP.icon("clamp")}Size at each screen width</h3><div class="clamp-list">${widths.map((w) => { const s = at(w); return `<div class="clamp-row"><span class="mono dim">${w}px</span><span class="clamp-sample" style="font-size:${Math.min(s, 72)}px">Aa</span><b class="mono">${r(s)}px</b><span class="bar"><i style="width:${(s / Math.max(hi, 1)) * 100}%"></i></span></div>`; }).join("")}</div>`
        };
      }
    }
  });
})();
