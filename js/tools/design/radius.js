/* Border radius builder, including organic blob shapes */
(function () {
  const u = DP.u, $ = u.$;
  const PRESETS = { Card: [12, 12, 12, 12, 12, 12, 12, 12], Pill: [999, 999, 999, 999, 999, 999, 999, 999], Tab: [14, 14, 0, 0, 14, 14, 0, 0], "Speech bubble": [24, 24, 24, 4, 24, 24, 24, 4], Leaf: [0, 70, 0, 70, 0, 70, 0, 70], "Blob 1": [30, 70, 70, 30, 30, 30, 70, 70], "Blob 2": [63, 37, 54, 46, 55, 48, 52, 45], Egg: [50, 50, 50, 50, 60, 60, 40, 40] };
  const CORNERS = ["Top left", "Top right", "Bottom right", "Bottom left"];
  DP.register({
    id: "border-radius", cat: "design", icon: "radius", name: "Border Radius", short: "border radius",
    desc: "Shape corners with sliders, from simple cards and pills to organic blob shapes, and copy the CSS.",
    keywords: "border radius css corners rounded blob shape pill organic",
    explain: "<p><code>border-radius</code> rounds an element's corners. Each corner can also take two values, horizontal and vertical, written after a slash. That is how organic “blob” shapes are made without any image.</p><p>Use pixels for cards and buttons, and switch to percent for shapes that should keep their look at any size.</p>",
    example: null,
    mount(body) {
      const o = Object.assign({ v: PRESETS["Blob 1"].slice(), unit: "%", ellipse: true }, u.store.get("opt.border-radius", {}));
      body.innerHTML = `
        <div class="chips">${Object.keys(PRESETS).map((k) => `<button type="button" class="chip-btn" data-p="${u.attr(k)}">${k}</button>`).join("")}</div>
        <div class="panes two">
          <div class="pane"><div class="br-stage"><div class="br-shape" data-shape></div></div></div>
          <div class="pane"><div class="pane-head"><h2>Corners</h2><span class="grow"></span><div class="seg" role="group" aria-label="Unit" data-unit><button type="button" data-v="px">px</button><button type="button" data-v="%">%</button></div><label class="check"><input type="checkbox" id="brE"${o.ellipse ? " checked" : ""}> Separate vertical values</label></div>
            <div class="slider-grid" data-sliders></div><div data-rows></div></div>
        </div>`;
      let css = "";
      function sliders() {
        const max = o.unit === "%" ? 100 : 200;
        $("[data-sliders]", body).innerHTML = CORNERS.map((c, i) => `<label class="field range" for="br${i}">${c} <input type="range" id="br${i}" data-i="${i}" min="0" max="${max}" value="${Math.min(o.v[i], max)}"><output class="mono">${Math.min(o.v[i], max)}</output></label>`).join("") + (o.ellipse ? CORNERS.map((c, i) => `<label class="field range" for="brv${i}">${c}, vertical <input type="range" id="brv${i}" data-i="${i + 4}" min="0" max="${max}" value="${Math.min(o.v[i + 4], max)}"><output class="mono">${Math.min(o.v[i + 4], max)}</output></label>`).join("") : "");
        u.$$("[data-i]", body).forEach((s) => s.addEventListener("input", () => { o.v[+s.dataset.i] = +s.value; s.nextElementSibling.textContent = s.value; run(); }));
      }
      function run() {
        u.store.set("opt.border-radius", o);
        u.$$("[data-unit] button", body).forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === o.unit));
        const max = o.unit === "%" ? 100 : 999, h = o.v.slice(0, 4).map((x) => Math.min(x, max) + o.unit), v = o.v.slice(4).map((x) => Math.min(x, max) + o.unit);
        const short = (a) => (a.every((x) => x === a[0]) ? a[0] : a[0] === a[2] && a[1] === a[3] ? `${a[0]} ${a[1]}` : a.join(" "));
        const val = o.ellipse && short(h) !== short(v) ? `${short(h)} / ${short(v)}` : short(h);
        css = `border-radius: ${val};`;
        $("[data-shape]", body).style.borderRadius = val;
        const rows = $("[data-rows]", body); rows.innerHTML = "";
        rows.appendChild(DP.ui.rows([{ k: "CSS", v: css }, { k: "Tailwind", v: `rounded-[${val.replace(/\s+/g, "_")}]` }]));
      }
      u.$$("[data-p]", body).forEach((b) => b.addEventListener("click", () => { const p = PRESETS[b.dataset.p]; o.v = p.slice(); o.unit = /Card|Pill|Tab|Speech/.test(b.dataset.p) ? "px" : "%"; o.ellipse = !/Card|Pill|Tab|Speech/.test(b.dataset.p); $("#brE", body).checked = o.ellipse; sliders(); run(); }));
      u.$$("[data-unit] button", body).forEach((b) => b.addEventListener("click", () => { o.unit = b.dataset.v; sliders(); run(); }));
      $("#brE", body).addEventListener("change", (e) => { o.ellipse = e.target.checked; if (o.ellipse) for (let i = 0; i < 4; i++) o.v[i + 4] = o.v[i]; sliders(); run(); });
      sliders(); run();
      return { run, copy: () => css, get: () => "", set: () => run(), focus: () => $("#br0", body).focus(), clear: run };
    }
  });
})();
