/* Colour converter: HEX, RGB, HSL, OKLCH, plus a 50 to 950 shade scale */
(function () {
  const u = DP.u, $ = u.$;
  function oklch({ r, g, b }) {
    const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    const R = lin(r), G = lin(g), B = lin(b);
    const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, Bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    const C = Math.sqrt(A * A + Bb * Bb); let h = (Math.atan2(Bb, A) * 180) / Math.PI; if (h < 0) h += 360;
    return { L: L * 100, C, h };
  }
  const STEPS = [[50, 97], [100, 93], [200, 86], [300, 76], [400, 64], [500, 52], [600, 43], [700, 35], [800, 27], [900, 20], [950, 12]];
  DP.register({
    id: "color", cat: "design", icon: "color", name: "Colour Converter", short: "colour formats",
    desc: "Convert any colour between HEX, RGB, HSL and OKLCH, check contrast, and get a full 50 to 950 shade scale.",
    keywords: "color colour hex rgb hsl oklch convert picker palette shades tints tailwind css",
    explain: "<p>The same colour can be written many ways. Design tools give <code>#C2410C</code>, CSS can use <code>rgb()</code>, <code>hsl()</code> or the newer <code>oklch()</code>, which keeps brightness even when you change the hue.</p><p>Type any format or use the picker. You also get contrast against white and black, and a shade scale from 50 to 950 like the ones in Tailwind and most design systems.</p>",
    example: "#C2410C",
    detect(s) { return /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(s) || /^(rgb|hsl)a?\(/i.test(s) ? { score: 91, why: "A colour", sub: "Convert it and see its shades" } : null; },
    mount(body, api) {
      body.innerHTML = `
        <div class="color-top">
          <label class="swatch-big" for="colPick" data-sw><input type="color" id="colPick" aria-label="Colour picker"><span class="mono" data-swtext></span></label>
          <div class="color-in">
            <label class="lab" for="colIn">Any colour</label>
            <input class="input mono lg" id="colIn" spellcheck="false" autocomplete="off" placeholder="#C2410C, rgb(194 65 12), hsl(17 88% 40%) or tomato">
            <div data-msg></div>
            <div class="pills" data-contrast></div>
          </div>
        </div>
        <div class="panes two">
          <div class="pane"><div class="pane-head"><h2>Formats</h2></div><div data-rows></div></div>
          <div class="pane"><div class="pane-head"><h2>Shade scale</h2><span class="meta">Click a shade to copy</span></div><div class="scale" data-scale></div></div>
        </div>`;
      const inp = $("#colIn", body);
      let hex = "";
      function run() {
        const c = u.parseColor(inp.value), msg = $("[data-msg]", body);
        if (!c) { msg.innerHTML = inp.value.trim() ? DP.ui.msg({ t: "bad", text: "I can't read that colour. Try #RRGGBB, rgb(), hsl() or a CSS name like teal." }) : ""; return; }
        msg.innerHTML = "";
        hex = u.hex(Object.assign({}, c, { a: 1 }));
        const hsl = u.rgbToHsl(c), ok = oklch(c), a = c.a < 1 ? c.a : null;
        const sw = $("[data-sw]", body); sw.style.setProperty("--sw", u.hex(c));
        $("[data-swtext]", body).textContent = hex.toUpperCase();
        $("[data-swtext]", body).style.color = u.contrast(c, { r: 255, g: 255, b: 255 }) > 3 ? "#fff" : "#111";
        $("#colPick", body).value = hex;
        const W = u.contrast(c, { r: 255, g: 255, b: 255 }), K = u.contrast(c, { r: 0, g: 0, b: 0 });
        const tag = (n) => (n >= 7 ? "ok" : n >= 4.5 ? "ok" : n >= 3 ? "warn" : "bad");
        $("[data-contrast]", body).innerHTML = `<span class="pill ${tag(W)}">On white ${W.toFixed(2)}:1 ${W >= 4.5 ? "· AA" : W >= 3 ? "· large text only" : "· fails"}</span><span class="pill ${tag(K)}">On black ${K.toFixed(2)}:1 ${K >= 4.5 ? "· AA" : K >= 3 ? "· large text only" : "· fails"}</span>`;
        const rows = $("[data-rows]", body); rows.innerHTML = "";
        rows.appendChild(DP.ui.rows([
          { k: "HEX", v: a != null ? u.hex(c) : hex.toUpperCase() }, { k: "RGB", v: a != null ? `rgb(${c.r} ${c.g} ${c.b} / ${a})` : `rgb(${c.r}, ${c.g}, ${c.b})` },
          { k: "HSL", v: `hsl(${hsl.h} ${hsl.s}% ${hsl.l}%${a != null ? " / " + a : ""})` }, { k: "OKLCH", v: `oklch(${ok.L.toFixed(1)}% ${ok.C.toFixed(3)} ${ok.h.toFixed(1)}${a != null ? " / " + a : ""})` },
          { k: "CSS variable", v: `--brand: ${hex};` }, { k: "Tailwind", v: `bg-[${hex}]` }, { k: "Android", v: `#${a != null ? Math.round(a * 255).toString(16).padStart(2, "0") : "FF"}${hex.slice(1)}`.toUpperCase(), sub: "ARGB order" },
          { k: "Swift", v: `Color(red: ${(c.r / 255).toFixed(3)}, green: ${(c.g / 255).toFixed(3)}, blue: ${(c.b / 255).toFixed(3)})` }
        ]));
        $("[data-scale]", body).innerHTML = STEPS.map(([n, L]) => {
          const rgb = u.hslToRgb(hsl.h, Math.min(100, hsl.s + (L > 80 ? -8 : L < 25 ? 6 : 0)), L), h2 = u.hex(rgb);
          const near = Math.abs(L - hsl.l) < 5;
          return `<button type="button" class="shade${near ? " near" : ""}" data-hex="${h2}" style="--sh:${h2};--shi:${u.contrast(rgb, { r: 255, g: 255, b: 255 }) > 4.5 ? "#fff" : "#111"}"><b>${n}</b><span class="mono">${h2}</span></button>`;
        }).join("");
        u.$$("[data-hex]", $("[data-scale]", body)).forEach((b) => b.addEventListener("click", () => u.copy(b.dataset.hex)));
      }
      inp.addEventListener("input", () => { run(); api.remember(inp.value); });
      $("#colPick", body).addEventListener("input", (e) => { inp.value = e.target.value.toUpperCase(); run(); api.remember(inp.value); });
      return { run, copy: () => hex, get: () => inp.value, set: (v) => { inp.value = v == null ? "" : String(v); run(); }, focus: () => inp.focus(), clear: () => { inp.value = ""; run(); } };
    }
  });
})();
