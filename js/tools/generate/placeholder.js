/* Placeholder image generator: any size, colour and label, as PNG or SVG */
(function () {
  const u = DP.u, $ = u.$;
  const PRESETS = [["1200×630", "Social card"], ["1920×1080", "Full HD"], ["1080×1080", "Square post"], ["800×600", "4:3"], ["400×400", "Avatar"], ["320×50", "Mobile banner"]];
  DP.register({
    id: "placeholder", cat: "generate", icon: "placeholder", name: "Placeholder Image", short: "placeholder images",
    desc: "Make placeholder images of any size, colour and label, as PNG or SVG, without calling a server.",
    keywords: "placeholder image dummy mockup png svg size banner",
    explain: "<p>Layouts need images before the real photos are ready. Placeholder services on the internet stop working offline and leak what you are building.</p><p>Set the size and colours, then copy a data URI or SVG straight into your HTML, CSS or tests. Common sizes like social share cards are one click away.</p>",
    example: null,
    mount(body) {
      const o = Object.assign({ w: 1200, h: 630, bg: "#DDE3EC", fg: "#566173", label: "", fmt: "svg" }, u.store.get("opt.placeholder", {}));
      body.innerHTML = `
        <div class="toolbar">
          <label class="field" for="phW">Width <input type="number" id="phW" min="1" max="4000" value="${o.w}"></label>
          <label class="field" for="phH">Height <input type="number" id="phH" min="1" max="4000" value="${o.h}"></label>
          <label class="field" for="phBg">Background <input type="color" id="phBg" value="${o.bg}"></label>
          <label class="field" for="phFg">Text <input type="color" id="phFg" value="${o.fg}"></label>
          <label class="field" for="phLabel">Label <input type="text" id="phLabel" value="${u.attr(o.label)}" placeholder="Size by default"></label>
          <div class="seg" role="group" aria-label="Format" data-fmt>${[["svg", "SVG"], ["png", "PNG"]].map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${o.fmt === v}">${l}</button>`).join("")}</div>
        </div>
        <div class="chips" data-presets>${PRESETS.map(([s, l]) => `<button type="button" class="chip-btn" data-size="${s}"><b class="mono">${s}</b>${l}</button>`).join("")}</div>
        <div class="pane"><div class="pane-head"><h2>Preview</h2><span class="meta" data-meta></span></div><div class="checker-stage" data-stage></div><div data-rows></div></div>`;
      let uri = "";
      function svgFor() {
        const label = o.label || `${o.w} × ${o.h}`, fs = Math.max(10, Math.round(Math.min(o.w, o.h) / 8));
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${o.w}" height="${o.h}" viewBox="0 0 ${o.w} ${o.h}"><rect width="100%" height="100%" fill="${o.bg}"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-weight="600" font-size="${fs}" fill="${o.fg}">${u.esc(label)}</text></svg>`;
      }
      function run() {
        o.w = u.clamp(+$("#phW", body).value || 1, 1, 4000); o.h = u.clamp(+$("#phH", body).value || 1, 1, 4000);
        u.store.set("opt.placeholder", o);
        const svg = svgFor();
        if (o.fmt === "svg") uri = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
        else {
          const c = document.createElement("canvas"); c.width = o.w; c.height = o.h;
          const x = c.getContext("2d"); x.fillStyle = o.bg; x.fillRect(0, 0, o.w, o.h);
          x.fillStyle = o.fg; x.font = `600 ${Math.max(10, Math.round(Math.min(o.w, o.h) / 8))}px ui-monospace, Menlo, monospace`; x.textAlign = "center"; x.textBaseline = "middle";
          x.fillText(o.label || `${o.w} × ${o.h}`, o.w / 2, o.h / 2); uri = c.toDataURL("image/png");
        }
        $("[data-stage]", body).innerHTML = `<img src="${uri}" alt="Placeholder image ${o.w} by ${o.h}" style="aspect-ratio:${o.w}/${o.h}">`;
        $("[data-meta]", body).textContent = `${o.w} × ${o.h} · ${o.fmt.toUpperCase()} · ${u.bytes(uri.length)}`;
        const rows = $("[data-rows]", body); rows.innerHTML = "";
        rows.appendChild(DP.ui.rows([
          { k: "Data URI", v: uri, html: u.esc(uri.slice(0, 110)) + "…" },
          { k: "HTML img", v: `<img src="${uri}" width="${o.w}" height="${o.h}" alt="">`, html: u.esc(`<img src="data:…" width="${o.w}" height="${o.h}" alt="">`) },
          o.fmt === "svg" ? { k: "SVG markup", v: svg, html: u.esc(svg.slice(0, 110)) + "…" } : null
        ]));
      }
      ["#phW", "#phH"].forEach((s) => $(s, body).addEventListener("input", run));
      $("#phBg", body).addEventListener("input", (e) => { o.bg = e.target.value; run(); });
      $("#phFg", body).addEventListener("input", (e) => { o.fg = e.target.value; run(); });
      $("#phLabel", body).addEventListener("input", (e) => { o.label = e.target.value; run(); });
      u.$$("[data-fmt] button", body).forEach((b) => b.addEventListener("click", () => { o.fmt = b.dataset.v; u.$$("[data-fmt] button", body).forEach((x) => x.setAttribute("aria-pressed", x === b)); run(); }));
      u.$$("[data-size]", body).forEach((b) => b.addEventListener("click", () => { const [w, h] = b.dataset.size.split("×"); $("#phW", body).value = w; $("#phH", body).value = h; run(); }));
      return { run, copy: () => uri, get: () => "", set: () => run(), focus: () => $("#phW", body).focus(), clear: run };
    }
  });
})();
