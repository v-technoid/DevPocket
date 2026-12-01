/* WCAG contrast checker with live preview and a suggested fix */
(function () {
  const u = DP.u, $ = u.$;
  function fix(fg, bg, target) {
    const hsl = u.rgbToHsl(fg), bgL = u.luminance(bg) > 0.4 ? -1 : 1;
    for (let step = 1; step <= 100; step++) {
      const L = u.clamp(hsl.l + bgL * step, 0, 100), c = u.hslToRgb(hsl.h, hsl.s, L);
      if (u.contrast(c, bg) >= target) return u.hex(c);
    }
    return bgL < 0 ? "#000000" : "#FFFFFF";
  }
  DP.register({
    id: "contrast", cat: "design", icon: "contrast", name: "Contrast Checker", short: "colour contrast",
    desc: "Check text and background colours against WCAG AA and AAA, preview them, and get a passing suggestion.",
    keywords: "contrast wcag accessibility a11y aa aaa color ratio readable",
    explain: "<p>Low contrast text is hard to read for everyone in bright sunlight and impossible for many people with low vision. WCAG sets minimum ratios: <b>4.5:1</b> for normal text and <b>3:1</b> for large text (24px, or 19px bold) and for icons and input borders.</p><p>Pick a text and background colour. If a check fails, the tool suggests the nearest colour that passes, keeping your hue.</p>",
    example: null,
    mount(body) {
      const o = Object.assign({ fg: "#8A93A3", bg: "#FFFFFF" }, u.store.get("opt.contrast", {}));
      body.innerHTML = `
        <div class="toolbar">
          <label class="field" for="ctFgP">Text <input type="color" id="ctFgP"><input type="text" id="ctFg" class="mono" spellcheck="false"></label>
          <button class="btn sm" type="button" id="ctSwap">${DP.icon("swap")}Swap</button>
          <label class="field" for="ctBgP">Background <input type="color" id="ctBgP"><input type="text" id="ctBg" class="mono" spellcheck="false"></label>
        </div>
        <div class="contrast-grid">
          <div class="ct-preview" data-prev>
            <p class="ct-l">Large heading text</p>
            <p class="ct-n">Normal body text at 16 pixels. The quick brown fox jumps over the lazy dog, and the order ships tomorrow.</p>
            <p class="ct-s">Small caption text at 13 pixels, the hardest size to read.</p>
            <div class="ct-ui"><span class="ct-btn">Button</span><span class="ct-input">Input border</span></div>
          </div>
          <div class="ct-score"><span class="lab">Contrast ratio</span><span class="ratio mono" data-ratio></span><div class="ct-checks" data-checks></div><div data-fix></div></div>
        </div>`;
      let ratio = 0;
      function run() {
        const fg = u.parseColor($("#ctFg", body).value), bg = u.parseColor($("#ctBg", body).value);
        if (!fg || !bg) return;
        o.fg = u.hex(fg); o.bg = u.hex(bg); u.store.set("opt.contrast", o);
        $("#ctFgP", body).value = o.fg; $("#ctBgP", body).value = o.bg;
        const p = $("[data-prev]", body); p.style.setProperty("--fg", o.fg); p.style.setProperty("--bg", o.bg);
        ratio = u.contrast(fg, bg);
        $("[data-ratio]", body).textContent = ratio.toFixed(2) + ":1";
        const checks = [["Normal text", "AA", 4.5], ["Normal text", "AAA", 7], ["Large text", "AA", 3], ["Large text", "AAA", 4.5], ["Icons and borders", "AA", 3]];
        $("[data-checks]", body).innerHTML = checks.map(([n, lvl, t]) => `<div class="ct-check ${ratio >= t ? "pass" : "fail"}">${DP.icon(ratio >= t ? "check" : "x")}<span>${n}</span><b>${lvl}</b><span class="dim mono">${t}:1</span></div>`).join("");
        const f = $("[data-fix]", body);
        if (ratio < 4.5) { const s = fix(fg, bg, 4.5); f.innerHTML = `<button type="button" class="btn" data-use="${s}"><span class="dot-sw" style="background:${s}"></span>Use ${s} for AA text</button>`; $("[data-use]", f).addEventListener("click", () => { $("#ctFg", body).value = s; run(); }); }
        else f.innerHTML = DP.ui.msg({ t: "ok", text: ratio >= 7 ? "Passes every text check." : "Passes AA for all text sizes." });
      }
      $("#ctFg", body).value = o.fg; $("#ctBg", body).value = o.bg;
      $("#ctFg", body).addEventListener("input", run); $("#ctBg", body).addEventListener("input", run);
      $("#ctFgP", body).addEventListener("input", (e) => { $("#ctFg", body).value = e.target.value; run(); });
      $("#ctBgP", body).addEventListener("input", (e) => { $("#ctBg", body).value = e.target.value; run(); });
      $("#ctSwap", body).addEventListener("click", () => { const a = $("#ctFg", body).value; $("#ctFg", body).value = $("#ctBg", body).value; $("#ctBg", body).value = a; run(); });
      return { run, copy: () => ratio.toFixed(2) + ":1", get: () => "", set: (v) => { if (v && u.parseColor(v)) $("#ctFg", body).value = v; run(); }, focus: () => $("#ctFg", body).focus(), clear: run };
    }
  });
})();
