/* JWT builder and verifier for HMAC tokens (HS256, HS384, HS512) */
(function () {
  const u = DP.u, $ = u.$;
  const b64url = (bytes) => u.bytesToB64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  async function sign(data, secret, alg) {
    const k = await crypto.subtle.importKey("raw", u.enc.encode(secret), { name: "HMAC", hash: "SHA-" + alg.slice(2) }, false, ["sign"]);
    return b64url(new Uint8Array(await crypto.subtle.sign("HMAC", k, u.enc.encode(data))));
  }
  DP.register({
    id: "jwt-builder", cat: "security", icon: "jwtsign", name: "JWT Builder", short: "signing JWTs",
    desc: "Create signed HS256 JWTs for testing, with one click claims, and verify any HMAC token against a secret.",
    keywords: "jwt sign create build token hs256 verify secret hmac test",
    explain: "<p>Testing an API often needs a token with specific claims: a different user, an admin role, or one that expires in a minute. This builds and signs a JWT with the HMAC algorithms most backends use in development.</p><p>Paste any HS256, HS384 or HS512 token in the verify box with its secret to check the signature. Do not paste production secrets into tools you do not trust. This one never sends them anywhere.</p>",
    example: null,
    mount(body, api) {
      const now = () => Math.floor(Date.now() / 1000);
      const o = Object.assign({ alg: "HS256", secret: "dev-secret-change-me", payload: JSON.stringify({ sub: "user_4821", name: "Priya Raman", role: "admin", iat: now(), exp: now() + 3600 }, null, 2) }, u.store.get("opt.jwt-builder", {}));
      body.innerHTML = `
        <div class="toolbar">
          <div class="seg" role="group" aria-label="Algorithm" data-alg>${["HS256", "HS384", "HS512"].map((a) => `<button type="button" data-v="${a}" aria-pressed="${o.alg === a}">${a}</button>`).join("")}</div>
          <label class="field wide" for="jbSecret">Secret <input type="text" id="jbSecret" class="mono" value="${u.attr(o.secret)}" autocomplete="off" spellcheck="false"></label>
        </div>
        <div class="chips">${[["iat", "Issued now"], ["exp1h", "Expires in 1 hour"], ["exp1d", "Expires in 1 day"], ["expired", "Already expired"], ["admin", "Make admin"], ["jti", "Add token ID"]].map(([k, l]) => `<button type="button" class="chip-btn" data-claim="${k}">${DP.icon("plus")}${l}</button>`).join("")}</div>
        <div class="panes two">
          <div class="pane"><div class="pane-head"><h2>Payload</h2></div><textarea class="code mid" id="jbPay" spellcheck="false">${u.esc(o.payload)}</textarea><div data-msg></div></div>
          <div class="pane"><div class="pane-head"><h2>Signed token</h2><span class="grow"></span><span data-tc></span></div><pre class="code-out mid jwt-out" data-tok tabindex="0"></pre></div>
        </div>
        <div class="pane"><div class="pane-head"><h2>Verify a token with the secret above</h2><span class="grow"></span><span data-vp class="pills"></span></div><textarea class="code tiny" id="jbVer" spellcheck="false" placeholder="Paste an HS256, HS384 or HS512 token"></textarea></div>`;
      let token = "";
      $("[data-tc]", body).appendChild(u.copyBtn(() => token, "Copy token"));
      async function run() {
        o.secret = $("#jbSecret", body).value; o.payload = $("#jbPay", body).value; u.store.set("opt.jwt-builder", o);
        const msg = $("[data-msg]", body); msg.innerHTML = "";
        if (!crypto.subtle) { msg.innerHTML = DP.ui.msg({ t: "bad", text: "Signing needs a secure page (https or localhost)." }); return; }
        let p; try { p = JSON.parse(o.payload); } catch (e) { msg.innerHTML = DP.ui.msg({ t: "bad", text: "The payload is not valid JSON." }); return; }
        const head = u.b64url(JSON.stringify({ alg: o.alg, typ: "JWT" })), pay = u.b64url(JSON.stringify(p));
        token = `${head}.${pay}.${await sign(head + "." + pay, o.secret, o.alg)}`;
        const [a, b, c] = token.split(".");
        $("[data-tok]", body).innerHTML = `<span class="p1">${a}</span>.<span class="p2">${b}</span>.<span class="p3">${c}</span>`;
        if (typeof p.exp === "number") msg.innerHTML = DP.ui.msg({ t: p.exp < now() ? "warn" : "ok", text: (p.exp < now() ? "Expired " : "Expires ") + u.relTime(p.exp * 1000) + "." });
        if (o.secret.length < 32) msg.insertAdjacentHTML("beforeend", DP.ui.msg({ t: "warn", text: `The secret is ${o.secret.length} characters. HS256 secrets should be at least 32 random characters in production.` }));
        verify();
      }
      async function verify() {
        const t = $("#jbVer", body).value.trim().replace(/^Bearer\s+/i, ""), vp = $("[data-vp]", body);
        if (!t) { vp.innerHTML = ""; return; }
        const parts = t.split(".");
        try {
          const h = JSON.parse(u.dec.decode(u.b64ToBytes(parts[0])));
          if (!/^HS(256|384|512)$/.test(h.alg)) { vp.innerHTML = `<span class="pill warn">${u.esc(h.alg)} needs a public key, not a secret</span>`; return; }
          const ok = (await sign(parts[0] + "." + parts[1], $("#jbSecret", body).value, h.alg)) === parts[2];
          vp.innerHTML = ok ? `<span class="pill ok">${DP.icon("check")}Signature valid</span>` : `<span class="pill bad">${DP.icon("x")}Signature does not match this secret</span>`;
        } catch (e) { vp.innerHTML = `<span class="pill bad">Not a valid JWT</span>`; }
      }
      const edit = (fn) => { try { const p = JSON.parse($("#jbPay", body).value); fn(p); $("#jbPay", body).value = JSON.stringify(p, null, 2); run(); } catch (e) { u.toast("Fix the payload JSON first"); } };
      u.$$("[data-claim]", body).forEach((b) => b.addEventListener("click", () => edit((p) => ({ iat: () => (p.iat = now()), exp1h: () => (p.exp = now() + 3600), exp1d: () => (p.exp = now() + 86400), expired: () => (p.exp = now() - 60), admin: () => (p.role = "admin"), jti: () => (p.jti = crypto.randomUUID ? crypto.randomUUID() : String(Date.now())) })[b.dataset.claim]())));
      u.$$("[data-alg] button", body).forEach((b) => b.addEventListener("click", () => { o.alg = b.dataset.v; u.$$("[data-alg] button", body).forEach((x) => x.setAttribute("aria-pressed", x === b)); run(); }));
      $("#jbSecret", body).addEventListener("input", run); $("#jbPay", body).addEventListener("input", run); $("#jbVer", body).addEventListener("input", verify);
      return { run, copy: () => token, get: () => "", set: (v) => { if (typeof v === "string" && v.split(".").length === 3) $("#jbVer", body).value = v; run(); }, focus: () => $("#jbPay", body).focus(), clear: run };
    }
  });
})();
