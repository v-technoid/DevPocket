/* px, rem, em, pt and percent converter with a common sizes table */
(function () {
  const u = DP.u;
  const fmt = (n) => +n.toFixed(4) + "";
  DP.register({
    id: "px-rem", cat: "design", icon: "pxrem", name: "px ⇄ rem", short: "CSS units",
    desc: "Convert px, rem, em, pt and percent for a given base font size, one value or a whole list.",
    keywords: "px rem em pt convert css units font size responsive",
    explain: "<p><code>rem</code> sizes are relative to the root font size, usually 16px. Using rem means text grows when people raise their browser's font size, which is good for accessibility.</p><p>Type values like <code>24px</code>, <code>1.5rem</code> or plain numbers (treated as px), separated by spaces or new lines. Change the base if your site sets a different root size.</p>",
    example: "12px 14px 16px 24px 1.5rem 2.25rem 48",
    detect(s) { return /^(\d+(\.\d+)?(px|rem|em|pt)\s*)+$/i.test(s) ? { score: 78, why: "CSS sizes", sub: "Convert between px and rem" } : null; },
    transform: {
      input: { label: "Values", placeholder: "24px 1.5rem 18", size: "tiny" },
      layout: "stack", outputLabel: "Conversions",
      options: [{ id: "base", type: "number", label: "Base font size px", value: 16, min: 1, max: 100 }],
      run(src, o) {
        const base = +o.base || 16;
        const vals = src.split(/[\s,;]+/).filter(Boolean).slice(0, 40);
        const rows = []; const bad = [];
        vals.forEach((v) => {
          const m = /^(-?\d*\.?\d+)(px|rem|em|pt|%)?$/i.exec(v);
          if (!m) { bad.push(v); return; }
          const n = +m[1], unit = (m[2] || "px").toLowerCase();
          const px = unit === "px" ? n : unit === "pt" ? (n * 96) / 72 : unit === "%" ? (n / 100) * base : n * base;
          rows.push({ k: v, v: `${fmt(px / base)}rem`, sub: `${fmt(px)}px · ${fmt(px / base)}em · ${fmt((px * 72) / 96)}pt · ${fmt((px / base) * 100)}%` });
        });
        const common = [10, 12, 13, 14, 15, 16, 18, 20, 24, 28, 32, 40, 48, 56, 64, 72];
        return {
          rows, msg: bad.length ? { t: "warn", text: "Skipped " + bad.join(", ") + ". Use a number with px, rem, em, pt or %." } : null,
          html: `<h3 class="sub-h">${DP.icon("pxrem")}Common sizes at ${base}px</h3><div class="unit-grid">${common.map((p) => `<button type="button" class="unit" data-copyv="${fmt(p / base)}rem"><b class="mono">${p}px</b><span class="mono">${fmt(p / base)}rem</span></button>`).join("")}</div>`,
          after(el) { u.$$("[data-copyv]", el).forEach((b) => b.addEventListener("click", () => u.copy(b.dataset.copyv))); }
        };
      }
    }
  });
})();
