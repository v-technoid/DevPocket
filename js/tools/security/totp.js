/* TOTP generator: live 2FA codes from a secret or otpauth link, plus new secrets with QR */
(function () {
  const u = DP.u, $ = u.$;
  const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const b32dec = (s) => { const c = s.toUpperCase().replace(/[\s=-]/g, ""); let bits = ""; for (const ch of c) { const i = B32.indexOf(ch); if (i < 0) throw new Error(`“${ch}” is not a Base32 character`); bits += i.toString(2).padStart(5, "0"); } return new Uint8Array((bits.match(/.{8}/g) || []).map((b) => parseInt(b, 2))); };
  const b32enc = (bytes) => { let bits = Array.from(bytes, (b) => b.toString(2).padStart(8, "0")).join(""); while (bits.length % 5) bits += "0"; return bits.match(/.{5}/g).map((b) => B32[parseInt(b, 2)]).join(""); };
  async function code(secret, step, digits, alg, t) {
    const ctr = Math.floor(t / 1000 / step), buf = new ArrayBuffer(8), dv = new DataView(buf);
    dv.setUint32(0, Math.floor(ctr / 4294967296)); dv.setUint32(4, ctr >>> 0);
    const k = await crypto.subtle.importKey("raw", secret, { name: "HMAC", hash: alg }, false, ["sign"]);
    const h = new Uint8Array(await crypto.subtle.sign("HMAC", k, buf));
    const off = h[h.length - 1] & 15;
    const n = ((h[off] & 127) << 24) | (h[off + 1] << 16) | (h[off + 2] << 8) | h[off + 3];
    return String(n % Math.pow(10, digits)).padStart(digits, "0");
  }
  function qrSvg(text) {
    if (!window.qrcode) return "";
    if (qrcode.stringToBytesFuncs && qrcode.stringToBytesFuncs["UTF-8"]) qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"];
    const q = qrcode(0, "M"); q.addData(text, "Byte"); q.make();
    const n = q.getModuleCount(), m = 2; let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`);
  }
  DP.register({
    id: "totp", cat: "security", icon: "totp", name: "TOTP Codes", short: "2FA codes",
    desc: "Generate live two factor codes from a secret or otpauth link, or create a new secret with its QR code.",
    keywords: "totp 2fa otp mfa authenticator google code otpauth hotp two factor",
    explain: "<p>Authenticator apps make a new 6 digit code every 30 seconds from a shared secret and the current time. This is TOTP, defined in RFC 6238.</p><p>Developers need it to test 2FA login flows without reaching for a phone, or to check that their server and an app agree. Paste a Base32 secret or a full <code>otpauth://</code> link. <b>Never paste the secret of a real account you care about into any website.</b></p>",
    example: null,
    detect(s) { return /^otpauth:\/\/totp\//i.test(s) ? { score: 97, why: "A 2FA setup link", sub: "See its live codes" } : null; },
    mount(body, api) {
      body.innerHTML = `
        <div class="toolbar">
          <label class="field wide" for="otS">Secret or otpauth link <input type="text" id="otS" class="mono" autocomplete="off" spellcheck="false" placeholder="JBSWY3DPEHPK3PXP"></label>
          <button class="btn" type="button" id="otNew">${DP.icon("sparkles")}New secret</button>
        </div>
        <div class="toolbar">
          <label class="field" for="otD">Digits <select id="otD"><option>6</option><option>8</option></select></label>
          <label class="field" for="otP">Period <select id="otP"><option value="30">30 sec</option><option value="60">60 sec</option></select></label>
          <label class="field" for="otA">Hash <select id="otA"><option value="SHA-1">SHA1</option><option value="SHA-256">SHA256</option><option value="SHA-512">SHA512</option></select></label>
          <label class="field" for="otL">Label <input type="text" id="otL" value="DevPocket:priya@acme.dev"></label>
        </div>
        <div class="panes two">
          <div class="pane totp-pane"><div class="totp-now"><div class="ring" data-ring><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19"/><circle cx="22" cy="22" r="19" data-arc/></svg><span data-left></span></div><div><span class="lab">Current code</span><b class="mono totp-code" data-code>——————</b><span class="dim" data-next></span></div></div><div data-msg></div></div>
          <div class="pane"><div class="pane-head"><h2>Set up in an app</h2></div><div class="qr-stage small" data-qr></div><div data-rows></div></div>
        </div>`;
      let cur = "", timer = 0, secretBytes = null, info = {};
      const inp = $("#otS", body);
      function read() {
        const v = inp.value.trim(); info = { label: $("#otL", body).value, issuer: "DevPocket" };
        let s = v;
        if (/^otpauth:/i.test(v)) {
          const url = new URL(v); s = url.searchParams.get("secret") || "";
          if (url.searchParams.get("digits")) $("#otD", body).value = url.searchParams.get("digits");
          if (url.searchParams.get("period")) $("#otP", body).value = url.searchParams.get("period");
          const a = (url.searchParams.get("algorithm") || "SHA1").toUpperCase(); $("#otA", body).value = a.replace("SHA", "SHA-");
          info.label = decodeURIComponent(url.pathname.replace(/^\/+totp\//i, "").replace(/^\//, "")) || info.label; $("#otL", body).value = info.label;
          info.issuer = url.searchParams.get("issuer") || info.issuer;
        }
        secretBytes = s ? b32dec(s) : null;
        return s.toUpperCase().replace(/\s/g, "");
      }
      async function tick() {
        if (!document.body.contains(body)) { clearInterval(timer); return; }
        const msg = $("[data-msg]", body);
        let s;
        try { s = read(); msg.innerHTML = ""; } catch (e) { msg.innerHTML = DP.ui.msg({ t: "bad", text: e.message + ". Secrets use A to Z and 2 to 7." }); return; }
        if (!secretBytes || !secretBytes.length) { $("[data-code]", body).textContent = "——————"; return; }
        if (!crypto.subtle) { msg.innerHTML = DP.ui.msg({ t: "bad", text: "Needs a secure page (https or localhost)." }); return; }
        const step = +$("#otP", body).value, d = +$("#otD", body).value, alg = $("#otA", body).value, now = Date.now();
        cur = await code(secretBytes, step, d, alg, now);
        const nxt = await code(secretBytes, step, d, alg, now + step * 1000);
        const left = step - (Math.floor(now / 1000) % step);
        $("[data-code]", body).textContent = cur.replace(d === 6 ? /(\d{3})(\d{3})/ : /(\d{4})(\d{4})/, "$1 $2");
        $("[data-next]", body).textContent = `Next code ${nxt} in ${left}s`;
        $("[data-left]", body).textContent = left;
        const arc = $("[data-arc]", body); arc.style.strokeDashoffset = String(119.4 * (1 - left / step)); $("[data-ring]", body).classList.toggle("low", left <= 5);
      }
      function setup() {
        let s; try { s = read(); } catch (e) { return; }
        const box = $("[data-rows]", body), qr = $("[data-qr]", body);
        if (!s) { qr.innerHTML = '<div class="empty">Add a secret to see its QR code.</div>'; box.innerHTML = ""; return; }
        const alg = $("#otA", body).value.replace("-", "");
        const uri = `otpauth://totp/${encodeURIComponent(info.label)}?secret=${s}&issuer=${encodeURIComponent(info.issuer)}&algorithm=${alg}&digits=${$("#otD", body).value}&period=${$("#otP", body).value}`;
        const src = qrSvg(uri); qr.innerHTML = src ? `<img src="${src}" alt="QR code to add this secret to an authenticator app" width="180" height="180">` : "";
        box.innerHTML = ""; box.appendChild(DP.ui.rows([{ k: "Secret", v: s }, { k: "otpauth link", v: uri }]));
      }
      const all = () => { setup(); tick(); };
      $("#otNew", body).addEventListener("click", () => { inp.value = b32enc(crypto.getRandomValues(new Uint8Array(20))); all(); api.remember(inp.value); });
      inp.addEventListener("input", () => { all(); api.remember(inp.value); });
      u.$$("select, #otL", body).forEach((x) => x.addEventListener("input", all));
      timer = setInterval(tick, 1000); api.onLeave(() => clearInterval(timer));
      return { run: all, copy: () => cur, get: () => inp.value, set: (v) => { inp.value = v ? String(v) : "JBSWY3DPEHPK3PXP"; all(); }, focus: () => inp.focus(), clear: () => { inp.value = ""; all(); } };
    }
  });
})();
