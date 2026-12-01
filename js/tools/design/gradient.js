/* CSS gradient builder: linear, radial and conic, with colour stops and presets */
(function () {
  const u = DP.u, $ = u.$;
  const PRESETS = [
    ["Ember", "linear", 135, [["#C2410C", 0], ["#F59E0B", 100]]], ["Dusk", "linear", 120, [["#6E46D9", 0], ["#C2255C", 100]]], ["Lagoon", "linear", 160, [["#0E8C7F", 0], ["#2F6FEB", 100]]],
    ["Mango", "linear", 90, [["#F2C057", 0], ["#FF8A3D", 55], ["#C2255C", 100]]], ["Spotlight", "radial", 0, [["#FFFFFF", 0], ["#DDE3EC", 60], ["#8A93A3", 100]]], ["Wheel", "conic", 0, [["#2F6FEB", 0], ["#6E46D9", 33], ["#C2255C", 66], ["#2F6FEB", 100]]]
  ];
  DP.register({
    id: "gradient", cat: "design", icon: "gradient", name: "Gradient Builder", short: "CSS gradients",
    desc: "Build linear, radial and conic CSS gradients with up to five colour stops and copy ready CSS.",
    keywords: "gradient css linear radial conic background color stops generator",
    explain: "<p>CSS gradients blend colours without an image file, so they stay sharp at any size and cost almost nothing to load.</p><p>Pick a type, an angle and your colour stops. The preview updates as you drag, and the CSS includes a solid fallback colour for very old browsers.</p>",
    example: null,
    mount(body) {
      const o = Object.assign({ type: "linear", angle: 135, stops: [["#C2410C", 0], ["#F59E0B", 100]] }, u.store.get("opt.gradient", {}));
      body.innerHTML = `
        <div class="toolbar">
          <div class="seg" role="group" aria-label="Type" data-type>${["linear", "radial", "conic"].map((v) => `<button type="button" data-v="${v}" aria-pressed="${o.type === v}">${u.cap(v)}</button>`).join("")}</div>
          <label class="field range" for="grA">Angle <input type="range" id="grA" min="0" max="360" value="${o.angle}"><output class="mono" data-av>${o.angle}°</output></label>
          <button class="btn sm" type="button" id="grAdd">${DP.icon("sparkles")}Add stop</button>
        </div>
        <div class="chips">${PRESETS.map((p, i) => `<button type="button" class="chip-btn preset" data-p="${i}"><span class="dot-sw" style="background:${p[1]}-gradient(${p[1] === "linear" ? p[2] + "deg," : p[1] === "conic" ? "from 0deg," : "circle,"}${p[3].map((s) => s[0] + " " + s[1] + "%").join(",")})"></span>${p[0]}</button>`).join("")}</div>
        <div class="panes two">
          <div class="pane"><div class="gr-preview" data-prev></div></div>
          <div class="pane"><div class="pane-head"><h2>Colour stops</h2></div><div class="stops" data-stops></div><div data-rows></div></div>
        </div>`;
      let css = "";
      const grad = () => { const st = o.stops.slice().sort((a, b) => a[1] - b[1]).map(([c, p]) => `${c} ${p}%`).join(", "); return o.type === "linear" ? `linear-gradient(${o.angle}deg, ${st})` : o.type === "radial" ? `radial-gradient(circle at center, ${st})` : `conic-gradient(from ${o.angle}deg, ${st})`; };
      function stops() {
        $("[data-stops]", body).innerHTML = o.stops.map(([c, p], i) => `<div class="stop"><input type="color" value="${c}" data-c="${i}" aria-label="Stop ${i + 1} colour"><input type="text" class="input mono" value="${c}" data-ct="${i}" aria-label="Stop ${i + 1} hex"><input type="range" min="0" max="100" value="${p}" data-p2="${i}" aria-label="Stop ${i + 1} position"><output class="mono">${p}%</output>${o.stops.length > 2 ? `<button class="copy" type="button" data-rm="${i}" aria-label="Remove stop">${DP.icon("x")}</button>` : '<span class="copy-spacer"></span>'}</div>`).join("");
        u.$$("[data-c]", body).forEach((x) => x.addEventListener("input", () => { o.stops[+x.dataset.c][0] = x.value; x.nextElementSibling.value = x.value; run(); }));
        u.$$("[data-ct]", body).forEach((x) => x.addEventListener("input", () => { const c = u.parseColor(x.value); if (c) { o.stops[+x.dataset.ct][0] = u.hex(c); x.previousElementSibling.value = u.hex(c); run(); } }));
        u.$$("[data-p2]", body).forEach((x) => x.addEventListener("input", () => { o.stops[+x.dataset.p2][1] = +x.value; x.nextElementSibling.textContent = x.value + "%"; run(); }));
        u.$$("[data-rm]", body).forEach((x) => x.addEventListener("click", () => { o.stops.splice(+x.dataset.rm, 1); stops(); run(); }));
      }
      function run() {
        u.store.set("opt.gradient", o);
        $("#grA", body).disabled = o.type === "radial";
        const g = grad(); $("[data-prev]", body).style.background = g;
        css = `background: ${o.stops[0][0]};\nbackground: ${g};`;
        const rows = $("[data-rows]", body); rows.innerHTML = "";
        rows.appendChild(DP.ui.rows([{ k: "CSS", v: css }, { k: "Value only", v: g }, { k: "Tailwind", v: `bg-[${g.replace(/\s+/g, "_")}]` }]));
      }
      u.$$("[data-type] button", body).forEach((b) => b.addEventListener("click", () => { o.type = b.dataset.v; u.$$("[data-type] button", body).forEach((x) => x.setAttribute("aria-pressed", x === b)); run(); }));
      $("#grA", body).addEventListener("input", (e) => { o.angle = +e.target.value; $("[data-av]", body).textContent = o.angle + "°"; run(); });
      $("#grAdd", body).addEventListener("click", () => { if (o.stops.length >= 5) { u.toast("Five stops is the limit here"); return; } o.stops.push([u.hex(u.hslToRgb(u.rand(360), 70, 55)), 50]); stops(); run(); });
      u.$$("[data-p]", body).forEach((b) => b.addEventListener("click", () => { const p = PRESETS[+b.dataset.p]; o.type = p[1]; o.angle = p[2] || o.angle; o.stops = p[3].map((s) => s.slice()); u.$$("[data-type] button", body).forEach((x) => x.setAttribute("aria-pressed", x.dataset.v === o.type)); $("#grA", body).value = o.angle; $("[data-av]", body).textContent = o.angle + "°"; stops(); run(); }));
      stops(); run();
      return { run, copy: () => css, get: () => "", set: () => run(), focus: () => $("#grA", body).focus(), clear: run };
    }
  });
})();
