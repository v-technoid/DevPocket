/* Cubic bezier easing editor with draggable handles and a live animation */
(function () {
  const u = DP.u, $ = u.$;
  const PRESETS = { ease: [0.25, 0.1, 0.25, 1], "ease-in": [0.42, 0, 1, 1], "ease-out": [0, 0, 0.58, 1], "ease-in-out": [0.42, 0, 0.58, 1], "out-expo": [0.16, 1, 0.3, 1], "in-out-cubic": [0.65, 0, 0.35, 1], "back-out": [0.34, 1.56, 0.64, 1], snappy: [0.2, 0.8, 0.2, 1] };
  DP.register({
    id: "easing", cat: "design", icon: "easing", name: "Easing Editor", short: "easing curves",
    desc: "Drag the handles to design a cubic-bezier easing curve, watch it animate, and copy it for CSS or JS.",
    keywords: "easing cubic bezier animation transition timing function curve css motion",
    explain: "<p>An easing curve controls how an animation speeds up and slows down. Linear motion looks robotic. Real objects ease in and out.</p><p>The horizontal axis is time and the vertical axis is progress. Drag the two handles, or start from a preset. Handles can go above or below the box to make the motion overshoot and settle back, like <b>back out</b>.</p>",
    example: null,
    mount(body) {
      let p = u.store.get("opt.easing", PRESETS["out-expo"]).slice(), dur = 800;
      body.innerHTML = `
        <div class="chips">${Object.keys(PRESETS).map((k) => `<button type="button" class="chip-btn" data-p="${k}">${k}</button>`).join("")}</div>
        <div class="panes two">
          <div class="pane"><div class="ease-wrap"><svg class="ease-svg" viewBox="-0.15 -0.65 1.3 2.3" data-svg aria-label="Easing curve editor" role="img">
            <rect x="0" y="0" width="1" height="1" class="ease-box"/><line x1="0" y1="1" x2="1" y2="0" class="ease-lin"/>
            <line data-l1 class="ease-arm"/><line data-l2 class="ease-arm"/><path data-path class="ease-path"/>
            <circle data-h="0" r="0.045" class="ease-h"/><circle data-h="1" r="0.045" class="ease-h h2"/></svg></div></div>
          <div class="pane"><div class="pane-head"><h2>Preview</h2><span class="grow"></span><label class="field range" for="ezD">Duration <input type="range" id="ezD" min="200" max="2000" step="50" value="${dur}"><output class="mono" data-dv>${dur}ms</output></label><button class="btn sm" type="button" id="ezPlay">${DP.icon("play")}Play</button></div>
            <div class="ease-track"><div class="ease-ball" data-ball></div><div class="ease-ghost" data-ghost></div></div><div class="ease-legend dim"><span><i class="dot-sw ball"></i>Your curve</span><span><i class="dot-sw ghost"></i>Linear</span></div><div data-rows></div></div>
        </div>`;
      const svg = $("[data-svg]", body);
      let css = "";
      const Y = (v) => 1 - v;
      function draw() {
        p = p.map((v, i) => (i % 2 === 0 ? u.clamp(+v.toFixed(2), 0, 1) : u.clamp(+v.toFixed(2), -0.6, 1.6)));
        u.store.set("opt.easing", p);
        $("[data-path]", body).setAttribute("d", `M0 1 C${p[0]} ${Y(p[1])} ${p[2]} ${Y(p[3])} 1 0`);
        const l1 = $("[data-l1]", body), l2 = $("[data-l2]", body);
        l1.setAttribute("x1", 0); l1.setAttribute("y1", 1); l1.setAttribute("x2", p[0]); l1.setAttribute("y2", Y(p[1]));
        l2.setAttribute("x1", 1); l2.setAttribute("y1", 0); l2.setAttribute("x2", p[2]); l2.setAttribute("y2", Y(p[3]));
        u.$$("[data-h]", body).forEach((h) => { const i = +h.dataset.h * 2; h.setAttribute("cx", p[i]); h.setAttribute("cy", Y(p[i + 1])); });
        const fn = `cubic-bezier(${p.join(", ")})`;
        css = fn;
        const rows = $("[data-rows]", body); rows.innerHTML = "";
        rows.appendChild(DP.ui.rows([{ k: "CSS", v: `transition: transform ${dur}ms ${fn};` }, { k: "Timing function", v: fn }, { k: "JS animate()", v: `el.animate(frames, { duration: ${dur}, easing: "${fn}" });` }, { k: "Framer Motion", v: `transition={{ duration: ${dur / 1000}, ease: [${p.join(", ")}] }}` }]));
      }
      function play() {
        const ball = $("[data-ball]", body), ghost = $("[data-ghost]", body);
        [ball, ghost].forEach((el) => { el.style.transition = "none"; el.style.left = "0%"; });
        void ball.offsetWidth;
        ball.style.transition = `left ${dur}ms ${css}`; ghost.style.transition = `left ${dur}ms linear`;
        ball.style.left = "calc(100% - 28px)"; ghost.style.left = "calc(100% - 28px)";
      }
      let drag = null;
      const toSvg = (e) => { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); };
      u.$$("[data-h]", body).forEach((h) => h.addEventListener("pointerdown", (e) => { drag = +h.dataset.h; h.setPointerCapture(e.pointerId); e.preventDefault(); }));
      svg.addEventListener("pointermove", (e) => { if (drag == null) return; const q = toSvg(e); p[drag * 2] = q.x; p[drag * 2 + 1] = 1 - q.y; draw(); });
      svg.addEventListener("pointerup", () => { if (drag != null) { drag = null; play(); } });
      u.$$("[data-p]", body).forEach((b) => b.addEventListener("click", () => { p = PRESETS[b.dataset.p].slice(); draw(); play(); }));
      $("#ezPlay", body).addEventListener("click", play);
      $("#ezD", body).addEventListener("input", (e) => { dur = +e.target.value; $("[data-dv]", body).textContent = dur + "ms"; draw(); });
      draw(); setTimeout(play, 300);
      return { run: draw, copy: () => css, get: () => "", set: () => draw(), focus: () => $("#ezPlay", body).focus(), clear: () => { p = PRESETS.ease.slice(); draw(); } };
    }
  });
})();
