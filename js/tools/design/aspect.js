/* Aspect ratio calculator: simplify a ratio and resize while keeping it */
(function () {
  const u = DP.u, $ = u.$;
  const COMMON = [["16:9", "Video, laptop screens"], ["4:3", "Older screens, iPad"], ["1:1", "Square posts"], ["3:2", "Photos"], ["21:9", "Ultrawide"], ["9:16", "Reels, Shorts, Stories"], ["4:5", "Instagram portrait"], ["1.91:1", "Link previews"]];
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  DP.register({
    id: "aspect", cat: "design", icon: "aspect", name: "Aspect Ratio", short: "aspect ratios",
    desc: "Simplify any width and height to a ratio, then resize to a new width or height without stretching.",
    keywords: "aspect ratio resize width height 16:9 video image calculator",
    explain: "<p>An aspect ratio is the shape of an image or video, written width to height. <code>1920 × 1080</code> is 16:9.</p><p>Enter a size to get its ratio, then type a new width or height to get the other side, so thumbnails, video embeds and banners never look squashed. Copy the CSS <code>aspect-ratio</code> rule to reserve space before the image loads.</p>",
    example: null,
    mount(body) {
      const o = Object.assign({ w: 1920, h: 1080, nw: 1280 }, u.store.get("opt.aspect", {}));
      body.innerHTML = `
        <div class="chips">${COMMON.map(([r, l]) => `<button type="button" class="chip-btn" data-r="${r}"><b class="mono">${r}</b>${l}</button>`).join("")}</div>
        <div class="panes two">
          <div class="pane"><div class="pane-head"><h2>Original size</h2></div>
            <div class="form-grid pad cols3">
              <label for="arW">Width<input class="input mono" type="number" id="arW" value="${o.w}"></label>
              <label for="arH">Height<input class="input mono" type="number" id="arH" value="${o.h}"></label>
              <label for="arNW">New width<input class="input mono" type="number" id="arNW" value="${o.nw}"></label>
            </div>
            <div class="ar-stage"><div class="ar-box" data-box><span class="mono" data-lbl></span></div></div></div>
          <div class="pane"><div class="pane-head"><h2>Results</h2></div><div data-rows></div></div>
        </div>`;
      let ratio = "";
      function run() {
        o.w = Math.max(1, +$("#arW", body).value || 1); o.h = Math.max(1, +$("#arH", body).value || 1); o.nw = Math.max(1, +$("#arNW", body).value || 1);
        u.store.set("opt.aspect", o);
        const W = Math.round(o.w * 100), H = Math.round(o.h * 100), g = gcd(W, H);
        ratio = `${W / g}:${H / g}`;
        const dec = o.w / o.h, nh = Math.round(o.nw / dec);
        const box = $("[data-box]", body); box.style.aspectRatio = `${o.w} / ${o.h}`;
        box.style.width = dec >= 1 ? "100%" : `${Math.max(18, dec * 100)}%`;
        $("[data-lbl]", body).textContent = ratio;
        const rows = $("[data-rows]", body); rows.innerHTML = "";
        rows.appendChild(DP.ui.rows([
          { k: "Ratio", v: ratio, sub: dec > 1 ? "Landscape" : dec < 1 ? "Portrait" : "Square" }, { k: "Decimal", v: dec.toFixed(4) },
          { k: "New size", v: `${o.nw} × ${nh}`, sub: "Width you typed, height worked out" }, { k: "CSS", v: `aspect-ratio: ${o.w} / ${o.h};` },
          { k: "Padding trick", v: `padding-top: ${+(100 / dec).toFixed(4)}%;`, sub: "For very old browsers" },
          { k: "Megapixels", v: ((o.w * o.h) / 1e6).toFixed(2) + " MP", copy: false }
        ]));
      }
      u.$$("input", body).forEach((x) => x.addEventListener("input", run));
      u.$$("[data-r]", body).forEach((b) => b.addEventListener("click", () => { const [a, c] = b.dataset.r.split(":").map(Number); $("#arH", body).value = Math.round((+$("#arW", body).value || 1920) * c / a); run(); }));
      run();
      return { run, copy: () => ratio, get: () => "", set: () => run(), focus: () => $("#arW", body).focus(), clear: run };
    }
  });
})();
