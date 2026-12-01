/* Box shadow builder with a smooth layered option */
(function () {
  const u = DP.u, $ = u.$;
  const PRESETS = { Subtle: { x: 0, y: 1, blur: 3, spread: 0, op: 12 }, Card: { x: 0, y: 8, blur: 24, spread: -4, op: 16 }, Floating: { x: 0, y: 24, blur: 60, spread: -12, op: 28 }, Sharp: { x: 6, y: 6, blur: 0, spread: 0, op: 100 }, Glow: { x: 0, y: 0, blur: 24, spread: 2, op: 45 } };
  const rgba = (hex, a) => { const c = u.parseColor(hex) || { r: 0, g: 0, b: 0 }; return `rgba(${c.r}, ${c.g}, ${c.b}, ${+(a).toFixed(3)})`; };
  DP.register({
    id: "shadow", cat: "design", icon: "shadow", name: "Box Shadow", short: "box shadows",
    desc: "Design box shadows with sliders and a live card, including smooth layered shadows that look natural.",
    keywords: "box shadow css elevation drop shadow layered neumorphism",
    explain: "<p>A <code>box-shadow</code> lifts an element off the page. Real shadows are soft and spread unevenly, so a single CSS shadow often looks flat or muddy.</p><p>Turn on <b>Layered</b> to stack several lighter shadows of growing size, which reads more like real light. Use a negative spread to keep the shadow under the card instead of around it.</p>",
    example: null,
    mount(body) {
      const o = Object.assign({ x: 0, y: 8, blur: 24, spread: -4, op: 16, color: "#141A23", inset: false, layered: true, bg: "#F4F5F8" }, u.store.get("opt.shadow", {}));
      const slider = (id, label, min, max) => `<label class="field range" for="sh-${id}">${label} <input type="range" id="sh-${id}" data-k="${id}" min="${min}" max="${max}" value="${o[id]}"><output class="mono" data-o="${id}">${o[id]}</output></label>`;
      body.innerHTML = `
        <div class="chips">${Object.keys(PRESETS).map((n) => `<button type="button" class="chip-btn" data-preset="${n}">${n}</button>`).join("")}</div>
        <div class="panes two">
          <div class="pane"><div class="sh-stage" data-stage><div class="sh-card" data-card><span class="ti lg" data-cat="design">${DP.icon("shadow")}</span><b>Preview card</b><span class="dim">Drag the sliders</span></div></div></div>
          <div class="pane"><div class="pane-head"><h2>Settings</h2></div>
            <div class="slider-grid">${slider("x", "X offset", -50, 50)}${slider("y", "Y offset", -50, 80)}${slider("blur", "Blur", 0, 120)}${slider("spread", "Spread", -40, 40)}${slider("op", "Opacity %", 0, 100)}
              <label class="field" for="sh-color">Colour <input type="color" id="sh-color" value="${o.color}"></label>
              <label class="field" for="sh-bg">Page <input type="color" id="sh-bg" value="${o.bg}"></label>
              <label class="check"><input type="checkbox" id="sh-inset"${o.inset ? " checked" : ""}> Inset</label>
              <label class="check"><input type="checkbox" id="sh-layer"${o.layered ? " checked" : ""}> Layered, smoother</label>
            </div><div data-rows></div></div>
        </div>`;
      let css = "";
      function value() {
        const ins = o.inset ? "inset " : "";
        if (!o.layered || o.inset) return `${ins}${o.x}px ${o.y}px ${o.blur}px ${o.spread}px ${rgba(o.color, o.op / 100)}`;
        const n = 4; return Array.from({ length: n }, (_, i) => { const f = Math.pow(2, i) / Math.pow(2, n - 1); return `${Math.round(o.x * f)}px ${Math.round(o.y * f)}px ${Math.round(o.blur * f)}px ${Math.round(o.spread * f)}px ${rgba(o.color, (o.op / 100) / (n - 1) * 1.6)}`; }).join(",\n    ");
      }
      function run() {
        u.store.set("opt.shadow", o);
        u.$$("[data-o]", body).forEach((x) => (x.textContent = o[x.dataset.o]));
        const v = value(); css = `box-shadow: ${v};`;
        $("[data-card]", body).style.boxShadow = v.replace(/\n\s*/g, " ");
        $("[data-stage]", body).style.background = o.bg;
        const rows = $("[data-rows]", body); rows.innerHTML = "";
        rows.appendChild(DP.ui.rows([{ k: "CSS", v: css, html: `<pre class="inline-pre">${u.esc(css)}</pre>` }, { k: "Tailwind", v: `shadow-[${v.replace(/\n\s*/g, "").replace(/\s+/g, "_")}]` }]));
      }
      u.$$("[data-k]", body).forEach((x) => x.addEventListener("input", () => { o[x.dataset.k] = +x.value; run(); }));
      $("#sh-color", body).addEventListener("input", (e) => { o.color = e.target.value; run(); });
      $("#sh-bg", body).addEventListener("input", (e) => { o.bg = e.target.value; run(); });
      $("#sh-inset", body).addEventListener("change", (e) => { o.inset = e.target.checked; run(); });
      $("#sh-layer", body).addEventListener("change", (e) => { o.layered = e.target.checked; run(); });
      u.$$("[data-preset]", body).forEach((b) => b.addEventListener("click", () => { Object.assign(o, PRESETS[b.dataset.preset]); u.$$("[data-k]", body).forEach((x) => (x.value = o[x.dataset.k])); run(); }));
      run();
      return { run, copy: () => css, get: () => "", set: () => run(), focus: () => $("#sh-x", body).focus(), clear: run };
    }
  });
})();
