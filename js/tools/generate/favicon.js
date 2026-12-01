/* Favicon and app icon generator from text, emoji or an image */
(function () {
  const u = DP.u, $ = u.$;
  const SIZES = [[16, "favicon-16.png", "Browser tab"], [32, "favicon-32.png", "Browser tab, high DPI"], [48, "favicon-48.png", "Windows"], [180, "apple-touch-icon.png", "iPhone home screen"], [192, "icon-192.png", "Android, PWA"], [512, "icon-512.png", "PWA splash, stores"]];
  const sandboxed = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
  DP.register({
    id: "favicon", cat: "generate", icon: "favicon", name: "Favicon Generator", short: "favicons",
    desc: "Make every favicon and app icon size from text, an emoji or your logo, with the HTML and manifest lines.",
    keywords: "favicon icon png apple touch icon pwa manifest generator logo emoji",
    explain: "<p>Browsers, phones and app stores each want a different icon size: 16 and 32 pixels for tabs, 180 for iPhone home screens, 192 and 512 for Android and installable web apps.</p><p>Type a letter or emoji, or drop your logo, then copy each PNG as a data URI along with the HTML and manifest lines. When DevPocket runs from your own folder or site, you also get download buttons.</p>",
    example: null,
    mount(body) {
      const o = Object.assign({ text: "D", bg: "#C2410C", fg: "#FFFFFF", shape: "round", font: 62 }, u.store.get("opt.favicon", {}));
      let img = null;
      body.innerHTML = `
        <div class="toolbar">
          <label class="field" for="fvT">Text or emoji <input type="text" id="fvT" value="${u.attr(o.text)}" maxlength="3" style="width:80px"></label>
          <label class="field" for="fvBg">Background <input type="color" id="fvBg" value="${o.bg}"></label>
          <label class="field" for="fvFg">Text colour <input type="color" id="fvFg" value="${o.fg}"></label>
          <div class="seg" role="group" aria-label="Shape" data-shape>${[["square", "Square"], ["round", "Rounded"], ["circle", "Circle"]].map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${o.shape === v}">${l}</button>`).join("")}</div>
          <label class="field range" for="fvS">Text size <input type="range" id="fvS" min="30" max="90" value="${o.font}"><output class="mono" data-sv>${o.font}%</output></label>
          <label class="btn" for="fvFile">${DP.icon("upload")}Use an image<input type="file" id="fvFile" accept="image/*" class="visually-hidden"></label>
        </div>
        <div class="pane"><div class="pane-head"><h2>Every size</h2><span class="grow"></span><span class="meta">Click a size to copy its data URI</span></div><div class="fav-grid" data-grid></div></div>
        <div class="pane"><div class="pane-head"><h2>Add to your site</h2></div><div data-rows></div></div>`;
      const uris = {};
      function draw(size) {
        const c = document.createElement("canvas"); c.width = c.height = size; const x = c.getContext("2d");
        const r = o.shape === "circle" ? size / 2 : o.shape === "round" ? size * 0.22 : 0;
        x.beginPath(); if (x.roundRect) x.roundRect(0, 0, size, size, r); else x.rect(0, 0, size, size); x.closePath();
        if (img) { x.save(); x.clip(); const s = Math.max(size / img.width, size / img.height); x.drawImage(img, (size - img.width * s) / 2, (size - img.height * s) / 2, img.width * s, img.height * s); x.restore(); }
        else { x.fillStyle = o.bg; x.fill(); x.fillStyle = o.fg; x.textAlign = "center"; x.textBaseline = "middle"; x.font = `700 ${Math.round((size * o.font) / 100)}px "IBM Plex Sans", system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`; x.fillText(o.text || "?", size / 2, size / 2 + size * 0.04); }
        return c.toDataURL("image/png");
      }
      function run() {
        o.text = $("#fvT", body).value; o.bg = $("#fvBg", body).value; o.fg = $("#fvFg", body).value; o.font = +$("#fvS", body).value; $("[data-sv]", body).textContent = o.font + "%";
        u.store.set("opt.favicon", o);
        $("[data-grid]", body).innerHTML = SIZES.map(([s, name, use]) => { uris[s] = draw(s); return `<div class="fav"><button type="button" class="fav-img" data-s="${s}" title="Copy ${name} as a data URI"><img src="${uris[s]}" width="${Math.min(s, 96)}" height="${Math.min(s, 96)}" alt="${s} pixel icon"></button><b class="mono">${s}×${s}</b><span>${use}</span>${sandboxed ? "" : `<a class="btn sm" href="${uris[s]}" download="${name}">${DP.icon("download")}${name}</a>`}</div>`; }).join("");
        u.$$("[data-s]", body).forEach((b) => b.addEventListener("click", () => u.copy(uris[b.dataset.s])));
        const rows = $("[data-rows]", body); rows.innerHTML = "";
        rows.appendChild(DP.ui.rows([
          { k: "HTML head", v: `<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">\n<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16.png">\n<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">\n<link rel="manifest" href="/manifest.webmanifest">` },
          { k: "Manifest icons", v: JSON.stringify({ icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" }] }, null, 2) },
          { k: "One line favicon", v: `<link rel="icon" href="${uris[32]}">`, html: u.esc(`<link rel="icon" href="data:image/png;base64,…">`), sub: "Inline, no file needed" }
        ]));
      }
      u.$$("#fvT, #fvBg, #fvFg, #fvS", body).forEach((x) => x.addEventListener("input", run));
      u.$$("[data-shape] button", body).forEach((b) => b.addEventListener("click", () => { o.shape = b.dataset.v; u.$$("[data-shape] button", body).forEach((x) => x.setAttribute("aria-pressed", x === b)); run(); }));
      $("#fvFile", body).addEventListener("change", (e) => { const f = e.target.files[0]; if (!f) return; DP.ui.readFile(f, "dataurl", (url) => { const im = new Image(); im.onload = () => { img = im; run(); u.toast("Using " + f.name); }; im.src = url; }); });
      run();
      return { run, copy: () => uris[32], get: () => "", set: () => run(), focus: () => $("#fvT", body).focus(), clear: () => { img = null; run(); } };
    }
  });
})();
