/* JWT Decoder: header, payload and claims explained, with expiry status */
(function () {
  const u = DP.u, $ = u.$;
  const SAMPLE = () => u.b64url(JSON.stringify({ alg: "HS256", typ: "JWT" })) + "." + u.b64url(JSON.stringify({ sub: "user_4821", name: "Priya Raman", email: "priya@acme.dev", role: "admin", iat: 1761100000, exp: 1800000000, iss: "auth.acme.dev", aud: "orders-api" })) + ".4fQm0sXH0vO9u1x3nWkq7mJ2Lw3T8bRzPpYc6eA1s9k";
  const NAMES = { iss: "Issuer", sub: "Subject", aud: "Audience", exp: "Expires", nbf: "Not before", iat: "Issued at", jti: "Token ID", name: "Name", email: "Email", role: "Role", roles: "Roles", scope: "Scope", azp: "Authorized party", auth_time: "Signed in at", nonce: "Nonce" };
  const HELP = { iss: "Who created the token", sub: "The user or thing it is about", aud: "Who it is meant for", jti: "Unique id, used to block reuse", scope: "What the token is allowed to do" };
  const ALG = { HS256: "HMAC with SHA256, shared secret", HS384: "HMAC with SHA384, shared secret", HS512: "HMAC with SHA512, shared secret", RS256: "RSA signature with SHA256, public key", RS512: "RSA with SHA512", ES256: "Elliptic curve P256 with SHA256", PS256: "RSA PSS with SHA256", EdDSA: "Ed25519 signature", none: "No signature at all" };

  DP.register({
    id: "jwt", cat: "encode", icon: "jwt", name: "JWT Decoder", short: "a JWT",
    desc: "Read the header and payload of a JSON Web Token, with expiry times shown in plain words.",
    keywords: "jwt token decode bearer auth claims exp oauth oidc",
    explain: "<p>A JWT is the long token your app sends in the <code>Authorization: Bearer</code> header after login. It has three parts split by dots: a header, a payload with user details (claims), and a signature.</p><p>Decoding shows who the token belongs to, which roles it carries, and whether it has expired. This page <b>does not verify the signature</b>, so never trust a token only because it decodes. Nothing leaves your browser, so it is safe to paste real tokens here.</p>",
    example: SAMPLE(),
    detect(s) { return /^(Bearer\s+)?eyJ[\w-]+\.eyJ[\w-]+\.[\w-]*$/.test(s) ? { score: 100, why: "Looks like a JWT", sub: "Three Base64 parts split by dots, starting with eyJ", value: s.replace(/^Bearer\s+/i, "") } : null; },
    mount(body, api) {
      body.innerHTML = `
        <div class="pane"><div class="pane-head"><h2>Token</h2><span class="grow"></span><span data-status class="pills"></span></div>
          <textarea class="code short" id="jwtIn" spellcheck="false" placeholder="Paste a token that starts with eyJ, with or without Bearer"></textarea>
          <div class="jwt-parts mono" data-parts aria-hidden="true"></div><div data-msg></div></div>
        <div class="pane"><div class="pane-head"><h2>Claims, explained</h2><span class="meta" data-alg></span></div><div data-claims></div></div>
        <div class="panes two">
          <div class="pane"><div class="pane-head"><h2>Header</h2><span class="grow"></span><span data-hc></span></div><pre class="code-out short" data-head tabindex="0"></pre></div>
          <div class="pane"><div class="pane-head"><h2>Payload</h2><span class="grow"></span><span data-pc></span></div><pre class="code-out short" data-pay tabindex="0"></pre></div>
        </div>`;
      const inp = $("#jwtIn", body);
      let H = "", P = "";
      $("[data-hc]", body).appendChild(u.copyBtn(() => H, "Copy header"));
      $("[data-pc]", body).appendChild(u.copyBtn(() => P, "Copy payload"));
      function run() {
        const raw = inp.value.trim().replace(/^Bearer\s+/i, "");
        const msg = $("[data-msg]", body), status = $("[data-status]", body), claims = $("[data-claims]", body), parts = $("[data-parts]", body);
        msg.innerHTML = ""; status.innerHTML = ""; parts.innerHTML = "";
        if (!raw) { H = P = ""; $("[data-head]", body).innerHTML = '<span class="ph">Header shows up here.</span>'; $("[data-pay]", body).innerHTML = '<span class="ph">Payload shows up here.</span>'; claims.innerHTML = '<div class="empty">Paste a token to see who it belongs to and when it expires.</div>'; $("[data-alg]", body).textContent = ""; return; }
        const seg = raw.split(".");
        try {
          if (seg.length < 2) throw new Error("A JWT has three parts separated by dots. This one has " + seg.length + ".");
          const head = JSON.parse(u.dec.decode(u.b64ToBytes(seg[0])));
          const pay = JSON.parse(u.dec.decode(u.b64ToBytes(seg[1])));
          parts.innerHTML = `<span class="p1">${u.esc(seg[0].slice(0, 24))}…</span>.<span class="p2">${u.esc(seg[1].slice(0, 32))}…</span>.<span class="p3">${u.esc((seg[2] || "").slice(0, 16))}${seg[2] && seg[2].length > 16 ? "…" : ""}</span>`;
          H = JSON.stringify(head, null, 2); P = JSON.stringify(pay, null, 2);
          $("[data-head]", body).innerHTML = u.hlJSON(H); $("[data-pay]", body).innerHTML = u.hlJSON(P);
          $("[data-alg]", body).textContent = head.alg ? head.alg + " · " + (ALG[head.alg] || "signature algorithm") : "";
          const now = Date.now() / 1000;
          if (typeof pay.exp === "number" && pay.exp < now) status.innerHTML = `<span class="pill bad">${DP.icon("x")}Expired ${u.esc(u.relTime(pay.exp * 1000))}</span>`;
          else if (typeof pay.nbf === "number" && pay.nbf > now) status.innerHTML = `<span class="pill warn">Not valid until ${u.esc(u.relTime(pay.nbf * 1000))}</span>`;
          else if (typeof pay.exp === "number") status.innerHTML = `<span class="pill ok">${DP.icon("check")}Active, expires ${u.esc(u.relTime(pay.exp * 1000))}</span>`;
          else status.innerHTML = `<span class="pill warn">No expiry set</span>`;
          if (String(head.alg).toLowerCase() === "none") msg.innerHTML = DP.ui.msg({ t: "bad", html: '<b>This token uses alg "none".</b> It has no signature, so anyone could have written it. Servers should reject it.' });
          else if (!seg[2]) msg.innerHTML = DP.ui.msg({ t: "warn", html: "<b>The signature part is empty.</b>" });
          else msg.innerHTML = DP.ui.msg({ t: "info", html: "Decoded locally. The signature is <b>not</b> checked, because that needs the secret or public key." });
          claims.innerHTML = "";
          claims.appendChild(DP.ui.rows(Object.keys(pay).map((k) => {
            const v = pay[k]; let sub = HELP[k] || "";
            if (["exp", "iat", "nbf", "auth_time"].includes(k) && typeof v === "number") sub = new Date(v * 1000).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) + " · " + u.relTime(v * 1000);
            return { k: NAMES[k] ? `${NAMES[k]} (${k})` : k, v: typeof v === "object" ? JSON.stringify(v) : String(v), sub };
          })));
        } catch (e) {
          H = P = ""; $("[data-head]", body).innerHTML = ""; $("[data-pay]", body).innerHTML = ""; claims.innerHTML = ""; $("[data-alg]", body).textContent = "";
          msg.innerHTML = DP.ui.msg({ t: "bad", html: `<b>This does not look like a valid JWT.</b> ${u.esc(/three parts/.test(e.message) ? e.message : "The header or payload could not be decoded. Make sure you copied the whole token.")}` });
        }
      }
      inp.addEventListener("input", () => { run(); api.remember(inp.value); });
      return { run, copy: () => P, get: () => inp.value, set: (v) => { inp.value = v == null ? "" : String(v); run(); }, focus: () => inp.focus(), clear: () => { inp.value = ""; run(); } };
    }
  });
})();
