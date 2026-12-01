/* QR code generator using the bundled qrcode-generator library, output as SVG */
(function () {
  const u = DP.u, $ = u.$;
  function build(text, ec, fg, bg, margin) {
    if (window.qrcode && qrcode.stringToBytesFuncs && qrcode.stringToBytesFuncs["UTF-8"]) qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"];
    const q = qrcode(0, ec); q.addData(text, "Byte"); q.make();
    const n = q.getModuleCount(), size = n + margin * 2;
    let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + margin} ${r + margin}h1v1h-1z`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="${bg}"/><path d="${d}" fill="${fg}"/></svg>`;
    return { svg, n, version: (n - 17) / 4 };
  }
  DP.register({
    id: "qr", cat: "generate", icon: "qr", name: "QR Code", short: "QR codes",
    desc: "Make a QR code for a link, Wi-Fi login, UPI payment or any text, as a crisp SVG you can scale.",
    keywords: "qr code generate svg wifi upi link barcode",
    explain: "<p>A QR code stores text that a phone camera can read, most often a link. It can also hold Wi-Fi details or a UPI payment request.</p><p>Higher error correction (Q or H) lets the code still scan when part of it is dirty or covered by a logo, but makes it denser. The result is an SVG, so it stays sharp at any print size. Long press or right click the preview to save it.</p>",
    example: "https://devpocket.app/?ref=qr",
    mount(body, api) {
      const o = Object.assign({ ec: "M", fg: "#141A23", bg: "#FFFFFF", margin: 2, kind: "text" }, u.store.get("opt.qr", {}));
      body.innerHTML = `
        <div class="toolbar">
          <div class="seg" role="group" aria-label="Content" data-kind>${[["text", "Text or link"], ["wifi", "Wi-Fi"], ["upi", "UPI payment"]].map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${o.kind === v}">${l}</button>`).join("")}</div>
          <div class="seg" role="group" aria-label="Error correction" data-ec>${["L", "M", "Q", "H"].map((v) => `<button type="button" data-v="${v}" aria-pressed="${o.ec === v}" title="Error correction ${v}">${v}</button>`).join("")}</div>
          <label class="field" for="qrFg">Dots <input type="color" id="qrFg" value="${o.fg}"></label>
          <label class="field" for="qrBg">Background <input type="color" id="qrBg" value="${o.bg}"></label>
          <label class="field range" for="qrM">Margin <input type="range" id="qrM" min="0" max="8" value="${o.margin}"><output class="mono" data-mv>${o.margin}</output></label>
        </div>
        <div class="panes two">
          <div class="pane"><div class="pane-head"><h2>Content</h2><span class="meta" data-len></span></div>
            <div data-form="text"><textarea class="code short" id="qrText" spellcheck="false" placeholder="A link or any text"></textarea></div>
            <div data-form="wifi" class="form-grid">
              <label for="qrSsid">Network name<input class="input" id="qrSsid" value="Acme Office" autocomplete="off"></label>
              <label for="qrPass">Password<input class="input mono" id="qrPass" value="correct-horse-42" autocomplete="off"></label>
              <label for="qrSec">Security<select class="input" id="qrSec"><option value="WPA">WPA or WPA2</option><option value="WEP">WEP</option><option value="nopass">None</option></select></label>
            </div>
            <div data-form="upi" class="form-grid">
              <label for="qrVpa">UPI ID<input class="input mono" id="qrVpa" value="acmetools@okhdfc" autocomplete="off"></label>
              <label for="qrPn">Payee name<input class="input" id="qrPn" value="Acme Tools" autocomplete="off"></label>
              <label for="qrAm">Amount in ₹<input class="input mono" id="qrAm" value="499" inputmode="decimal" autocomplete="off"></label>
              <label for="qrTn">Note<input class="input" id="qrTn" value="Order 20481" autocomplete="off"></label>
            </div>
            <div data-msg></div>
          </div>
          <div class="pane qr-pane"><div class="pane-head"><h2>QR code</h2><span class="meta" data-meta></span></div><div class="qr-stage" data-stage></div><div data-rows></div></div>
        </div>`;
      let svg = "";
      const payload = () => {
        if (o.kind === "wifi") { const e = (s) => s.replace(/([\\;,:"])/g, "\\$1"); return `WIFI:T:${$("#qrSec", body).value};S:${e($("#qrSsid", body).value)};P:${e($("#qrPass", body).value)};;`; }
        if (o.kind === "upi") { const p = new URLSearchParams({ pa: $("#qrVpa", body).value.trim(), pn: $("#qrPn", body).value.trim(), am: $("#qrAm", body).value.trim(), cu: "INR", tn: $("#qrTn", body).value.trim() }); return "upi://pay?" + p.toString().replace(/\+/g, "%20"); }
        return $("#qrText", body).value;
      };
      function run() {
        u.store.set("opt.qr", o);
        u.$$("[data-form]", body).forEach((f) => (f.hidden = f.dataset.form !== o.kind));
        const text = payload(), msg = $("[data-msg]", body), stage = $("[data-stage]", body), rows = $("[data-rows]", body);
        $("[data-len]", body).textContent = text ? u.enc.encode(text).length + " bytes" : "";
        msg.innerHTML = ""; rows.innerHTML = "";
        if (!text) { stage.innerHTML = '<div class="empty">Type something to make a code.</div>'; svg = ""; return; }
        if (!window.qrcode) { msg.innerHTML = DP.ui.msg({ t: "bad", text: "The QR library did not load." }); return; }
        try {
          const r = build(text, o.ec, o.fg, o.bg, o.margin); svg = r.svg;
          const uri = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
          stage.innerHTML = `<img src="${uri}" alt="QR code for the content on the left" width="240" height="240">`;
          $("[data-meta]", body).textContent = `version ${r.version} · ${r.n} × ${r.n} modules`;
          rows.appendChild(DP.ui.rows([{ k: "SVG markup", v: svg, html: u.esc(svg.slice(0, 90)) + "…" }, { k: "Data URI", v: uri, html: u.esc(uri.slice(0, 80)) + "…" }, { k: "Encoded text", v: text }]));
          if (u.contrast(u.parseColor(o.fg), u.parseColor(o.bg)) < 4) msg.innerHTML = DP.ui.msg({ t: "warn", text: "The dot and background colours are close. Some phone cameras may fail to scan it." });
          else if (o.kind === "upi") msg.innerHTML = DP.ui.msg({ t: "info", text: "Scan it with any UPI app to check the payee and amount before you print it." });
        } catch (e) { stage.innerHTML = ""; msg.innerHTML = DP.ui.msg({ t: "bad", text: "That is too much text for one QR code. Try a shorter link or lower error correction." }); }
      }
      u.$$("[data-kind] button", body).forEach((b) => b.addEventListener("click", () => { o.kind = b.dataset.v; u.$$("[data-kind] button", body).forEach((x) => x.setAttribute("aria-pressed", x === b)); run(); }));
      u.$$("[data-ec] button", body).forEach((b) => b.addEventListener("click", () => { o.ec = b.dataset.v; u.$$("[data-ec] button", body).forEach((x) => x.setAttribute("aria-pressed", x === b)); run(); }));
      $("#qrFg", body).addEventListener("input", (e) => { o.fg = e.target.value; run(); });
      $("#qrBg", body).addEventListener("input", (e) => { o.bg = e.target.value; run(); });
      $("#qrM", body).addEventListener("input", (e) => { o.margin = +e.target.value; $("[data-mv]", body).textContent = o.margin; run(); });
      u.$$("[data-form] input, [data-form] select", body).forEach((x) => x.addEventListener("input", run));
      $("#qrText", body).addEventListener("input", () => api.remember($("#qrText", body).value));
      return { run, copy: () => svg, get: () => $("#qrText", body).value, set: (v) => { if (v != null && v !== "") { $("#qrText", body).value = String(v); if (o.kind !== "text") { o.kind = "text"; u.$$("[data-kind] button", body).forEach((x) => x.setAttribute("aria-pressed", x.dataset.v === "text")); } } run(); }, focus: () => $("#qrText", body).focus(), clear: () => { $("#qrText", body).value = ""; run(); } };
    }
  });
})();
