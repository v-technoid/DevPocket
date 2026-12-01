/* UUID generator (v4 random and v7 time ordered) and UUID inspector */
(function () {
  const u = DP.u, $ = u.$;
  const v4 = () => (crypto.randomUUID ? crypto.randomUUID() : v4fallback());
  function v4fallback() { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80; return fmt(b); }
  function v7() {
    const b = crypto.getRandomValues(new Uint8Array(16)); const ms = Date.now();
    for (let i = 0; i < 6; i++) b[i] = Math.floor(ms / Math.pow(2, 8 * (5 - i))) & 255;
    b[6] = (b[6] & 0x0f) | 0x70; b[8] = (b[8] & 0x3f) | 0x80; return fmt(b);
  }
  const fmt = (b) => { const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join(""); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`; };
  const RE = /^\{?([0-9a-f]{8})-?([0-9a-f]{4})-?([0-9a-f]{4})-?([0-9a-f]{4})-?([0-9a-f]{12})\}?$/i;

  DP.register({
    id: "uuid", cat: "generate", icon: "uuid", name: "UUID Generator", short: "a UUID",
    desc: "Create v4 random or v7 time ordered UUIDs, up to a thousand at once, and inspect any UUID.",
    keywords: "uuid guid generate random id v4 v7 unique primary key",
    explain: "<p>A UUID is a 128 bit ID like <code>3f2b8c1e-9d4a-4c61-b0e2-7a5f1c9d2e84</code>. You can create them anywhere without a central database and still never get a clash in practice.</p><p><b>v4</b> is fully random. <b>v7</b> starts with the current time, so new rows sort in order and database indexes stay fast. These use your browser's secure random generator.</p>",
    example: "018f3c2e-7b1a-7c3d-9e4f-5a6b7c8d9e0f",
    detect(s) { return RE.test(s) && s.includes("-") ? { score: 94, why: "Looks like a UUID", sub: "Check its version, variant and time" } : null; },
    mount(body, api) {
      const saved = u.store.get("opt.uuid", { n: 10, ver: "v4", up: false, nd: false, br: false });
      body.innerHTML = `
        <div class="toolbar">
          <div class="seg" role="group" aria-label="Version" data-ver>${[["v4", "v4 random"], ["v7", "v7 time ordered"]].map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${saved.ver === v}">${l}</button>`).join("")}</div>
          <label class="field" for="uuidN">How many <input type="number" id="uuidN" min="1" max="1000" value="${saved.n}"></label>
          <label class="check"><input type="checkbox" id="uuidUp"${saved.up ? " checked" : ""}> Uppercase</label>
          <label class="check"><input type="checkbox" id="uuidNd"${saved.nd ? " checked" : ""}> No dashes</label>
          <label class="check"><input type="checkbox" id="uuidBr"${saved.br ? " checked" : ""}> Wrap in { }</label>
          <button class="btn primary" type="button" id="uuidGo">${DP.icon("refresh")}Generate</button>
        </div>
        <div class="panes two">
          <div class="pane"><div class="pane-head"><h2>Generated</h2><span class="meta" data-meta></span><span class="grow"></span><span data-copy></span></div><pre class="code-out uuid-list" data-out tabindex="0"></pre></div>
          <div class="pane"><div class="pane-head"><h2>Inspect a UUID</h2></div>
            <textarea class="code short" id="uuidCheck" spellcheck="false" placeholder="Paste a UUID to see its version"></textarea><div data-info></div></div>
        </div>`;
      let list = "", ver = saved.ver;
      $("[data-copy]", body).appendChild(u.copyBtn(() => list, "Copy all"));
      const opt = () => ({ n: +$("#uuidN", body).value || 1, ver, up: $("#uuidUp", body).checked, nd: $("#uuidNd", body).checked, br: $("#uuidBr", body).checked });
      function gen() {
        const o = opt(); u.store.set("opt.uuid", o);
        const n = u.clamp(Math.round(o.n), 1, 1000), arr = [];
        for (let i = 0; i < n; i++) { let x = ver === "v7" ? v7() : v4(); if (o.nd) x = x.replace(/-/g, ""); if (o.up) x = x.toUpperCase(); if (o.br) x = "{" + x + "}"; arr.push(x); }
        list = arr.join("\n"); $("[data-out]", body).textContent = list;
        $("[data-meta]", body).textContent = n + (n === 1 ? " UUID" : " UUIDs") + " · " + ver;
      }
      function inspect() {
        const s = $("#uuidCheck", body).value.trim(), info = $("[data-info]", body);
        if (!s) { info.innerHTML = ""; return; }
        const m = RE.exec(s);
        if (!m) { info.innerHTML = DP.ui.msg({ t: "bad", html: "<b>Not a valid UUID.</b> A UUID has 32 hex digits, grouped 8, 4, 4, 4, 12." }); return; }
        const hex = m.slice(1).join(""), version = parseInt(m[3][0], 16), varN = parseInt(m[4][0], 16);
        const names = { 1: "v1 · time and MAC address", 2: "v2 · DCE security", 3: "v3 · MD5 of a name", 4: "v4 · random", 5: "v5 · SHA1 of a name", 6: "v6 · sortable time", 7: "v7 · Unix time, sortable", 8: "v8 · custom" };
        const rows = [
          { k: "Valid", html: '<span class="pill ok">Yes</span>', v: "", copy: false },
          { k: "Version", v: /^0+$/.test(hex) ? "Nil UUID, all zeros" : /^f+$/i.test(hex) ? "Max UUID, all ones" : names[version] || "Unknown", copy: false },
          { k: "Variant", v: varN >= 8 && varN <= 11 ? "RFC 9562, the standard one" : varN < 8 ? "NCS, legacy" : "Microsoft or reserved", copy: false },
          { k: "Standard form", v: m.slice(1).join("-").toLowerCase() }
        ];
        if (version === 7) { const ms = parseInt(hex.slice(0, 12), 16); rows.push({ k: "Created", v: new Date(ms).toISOString(), sub: u.relTime(ms) }); }
        if (version === 1) { const t = BigInt("0x" + hex.slice(13, 16) + hex.slice(8, 12) + hex.slice(0, 8)); const ms = Number((t - 122192928000000000n) / 10000n); rows.push({ k: "Created", v: new Date(ms).toISOString(), sub: u.relTime(ms) }); }
        info.innerHTML = ""; info.appendChild(DP.ui.rows(rows));
      }
      u.$$("[data-ver] button", body).forEach((b) => b.addEventListener("click", () => { ver = b.dataset.v; u.$$("[data-ver] button", body).forEach((x) => x.setAttribute("aria-pressed", x === b)); gen(); }));
      $("#uuidGo", body).addEventListener("click", gen);
      ["#uuidUp", "#uuidNd", "#uuidBr", "#uuidN"].forEach((s) => $(s, body).addEventListener("change", gen));
      $("#uuidCheck", body).addEventListener("input", () => { inspect(); api.remember($("#uuidCheck", body).value); });
      gen();
      return { run: gen, copy: () => list, get: () => $("#uuidCheck", body).value, set: (v) => { $("#uuidCheck", body).value = v == null ? "" : String(v); inspect(); }, focus: () => $("#uuidGo", body).focus(), clear: () => { $("#uuidCheck", body).value = ""; inspect(); } };
    }
  });
})();
