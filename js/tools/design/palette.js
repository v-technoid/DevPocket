/* Colour palette generator from colour harmony rules */
(function () {
  const u = DP.u, $ = u.$;
  const RULES = { complementary: [0, 180], analogous: [-30, 0, 30], triadic: [0, 120, 240], split: [0, 150, 210], tetradic: [0, 90, 180, 270], mono: null };
  const NAMES = ["primary", "secondary", "tertiary", "quaternary", "accent"];
  DP.register({
    id: "palette", cat: "design", icon: "palettegen", name: "Palette Generator", short: "colour palettes",
    desc: "Build a colour palette from one brand colour using colour wheel rules, and export CSS, SCSS or Tailwind.",
    keywords: "palette color colour scheme harmony complementary analogous triadic generator tailwind css variables",
    explain: "<p>Picking colours that work together is easier with the colour wheel. <b>Complementary</b> uses the opposite hue for strong contrast. <b>Analogous</b> uses neighbours for a calm look. <b>Triadic</b> and <b>tetradic</b> spread hues evenly for playful designs, and <b>monochrome</b> uses one hue at different lightness.</p><p>Start from your brand colour, press space or Shuffle for random ideas, and click any swatch to copy it.</p>",
    example: null,
    mount(body) {
      const o = Object.assign({ base: "#2F6FEB", rule: "split" }, u.store.get("opt.palette", {}));
      body.innerHTML = `
        <div class="toolbar">
          <label class="field" for="pgB">Base <input type="color" id="pgB" value="${o.base}"><input type="text" id="pgBt" class="mono" value="${o.base}" style="width:100px"></label>
          <div class="seg" role="group" aria-label="Rule" data-rule>${Object.keys(RULES).map((k) => `<button type="button" data-v="${k}" aria-pressed="${o.rule === k}">${k === "split" ? "Split" : k === "mono" ? "Monochrome" : u.cap(k)}</button>`).join("")}</div>
          <button class="btn" type="button" id="pgR">${DP.icon("random")}Shuffle</button>
        </div>
        <div class="palette-strip" data-strip></div>
        <div class="pane"><div class="pane-head"><h2>Export</h2></div><div data-rows></div></div>`;
      let cols = [];
      function run() {
        u.store.set("opt.palette", o);
        const c = u.parseColor(o.base) || { r: 47, g: 111, b: 235 }, h = u.rgbToHsl(c);
        cols = RULES[o.rule] ? RULES[o.rule].map((d) => u.hex(u.hslToRgb((h.h + d + 360) % 360, h.s, h.l))) : [18, 32, 46, 62, 80].map((L) => u.hex(u.hslToRgb(h.h, h.s, Math.abs(L - h.l) < 6 ? h.l : L)));
        if (o.rule !== "mono" && cols.length < 5) { cols.push(u.hex(u.hslToRgb(h.h, Math.max(8, h.s * 0.25), 96))); cols.push(u.hex(u.hslToRgb(h.h, Math.max(10, h.s * 0.35), 14))); }
        const label = (i) => (o.rule === "mono" || i < cols.length - 2 ? NAMES[i] : i === cols.length - 2 ? "surface" : "ink");
        $("[data-strip]", body).innerHTML = cols.map((x, i) => { const rgb = u.parseColor(x); return `<button type="button" class="pal" style="--pc:${x};--pi:${u.contrast(rgb, { r: 255, g: 255, b: 255 }) > 3.5 ? "#fff" : "#111"};--d:${i}" data-hex="${x}"><span class="mono">${x.toUpperCase()}</span><small>${label(i)}</small></button>`; }).join("");
        u.$$("[data-hex]", body).forEach((b) => b.addEventListener("click", () => u.copy(b.dataset.hex.toUpperCase())));
        const names = cols.map((_, i) => label(i));
        const rows = $("[data-rows]", body); rows.innerHTML = "";
        rows.appendChild(DP.ui.rows([
          { k: "CSS variables", v: `:root {\n${cols.map((x, i) => `  --${names[i]}: ${x};`).join("\n")}\n}`, html: `<pre class="inline-pre">${u.esc(`:root {\n${cols.map((x, i) => `  --${names[i]}: ${x};`).join("\n")}\n}`)}</pre>` },
          { k: "SCSS", v: cols.map((x, i) => `$${names[i]}: ${x};`).join("\n") },
          { k: "Tailwind", v: `colors: {\n${cols.map((x, i) => `  ${names[i]}: "${x}",`).join("\n")}\n}` },
          { k: "List", v: cols.join(", ") }
        ]));
      }
      const setBase = (v) => { const c = u.parseColor(v); if (!c) return; o.base = u.hex(c); $("#pgB", body).value = o.base; $("#pgBt", body).value = o.base; run(); };
      $("#pgB", body).addEventListener("input", (e) => setBase(e.target.value));
      $("#pgBt", body).addEventListener("input", (e) => setBase(e.target.value));
      u.$$("[data-rule] button", body).forEach((b) => b.addEventListener("click", () => { o.rule = b.dataset.v; u.$$("[data-rule] button", body).forEach((x) => x.setAttribute("aria-pressed", x === b)); run(); }));
      $("#pgR", body).addEventListener("click", () => setBase(u.hex(u.hslToRgb(u.rand(360), 55 + u.rand(30), 42 + u.rand(16)))));
      run();
      return { run, copy: () => cols.join(", "), get: () => "", set: (v) => { if (v) setBase(v); else run(); }, focus: () => $("#pgBt", body).focus(), clear: run };
    }
  });
})();
