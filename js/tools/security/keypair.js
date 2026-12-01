/* Key pair generator: RSA, ECDSA and Ed25519 as PEM, JWK and OpenSSH */
(function () {
  const u = DP.u, $ = u.$;
  const ALGS = {
    ed25519: ["Ed25519", { name: "Ed25519" }, "Small, fast, the modern default for SSH and signing"],
    p256: ["ECDSA P-256", { name: "ECDSA", namedCurve: "P-256" }, "Widely supported, used by JWT ES256 and TLS"],
    p384: ["ECDSA P-384", { name: "ECDSA", namedCurve: "P-384" }, "Stronger curve, used by JWT ES384"],
    rsa2048: ["RSA 2048", { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, "Works everywhere, the minimum size today"],
    rsa4096: ["RSA 4096", { name: "RSASSA-PKCS1-v1_5", modulusLength: 4096, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, "Slower to make, very strong"]
  };
  const pem = (buf, label) => `-----BEGIN ${label}-----\n${u.bytesToB64(new Uint8Array(buf)).match(/.{1,64}/g).join("\n")}\n-----END ${label}-----`;
  const u32 = (n) => new Uint8Array([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);
  const sshStr = (b) => { const x = typeof b === "string" ? u.enc.encode(b) : b; const o = new Uint8Array(4 + x.length); o.set(u32(x.length)); o.set(x, 4); return o; };
  const mpint = (b) => (b[0] & 0x80 ? sshStr(new Uint8Array([0, ...b])) : sshStr(b));
  const cat = (...a) => { const o = new Uint8Array(a.reduce((s, x) => s + x.length, 0)); let i = 0; a.forEach((x) => { o.set(x, i); i += x.length; }); return o; };
  async function sshPub(kind, pub) {
    let blob, name;
    if (kind === "ed25519") { name = "ssh-ed25519"; blob = cat(sshStr(name), sshStr(new Uint8Array(await crypto.subtle.exportKey("raw", pub)))); }
    else if (kind.startsWith("p")) { const c = kind === "p256" ? "nistp256" : "nistp384"; name = "ecdsa-sha2-" + c; blob = cat(sshStr(name), sshStr(c), sshStr(new Uint8Array(await crypto.subtle.exportKey("raw", pub)))); }
    else { const j = await crypto.subtle.exportKey("jwk", pub); name = "ssh-rsa"; blob = cat(sshStr(name), mpint(u.b64ToBytes(j.e)), mpint(u.b64ToBytes(j.n))); }
    const fp = "SHA256:" + u.bytesToB64(new Uint8Array(await crypto.subtle.digest("SHA-256", blob))).replace(/=+$/, "");
    return { line: `${name} ${u.bytesToB64(blob)} devpocket`, fp };
  }
  DP.register({
    id: "keypair", cat: "security", icon: "keypair", name: "Key Pair Generator", short: "key pairs",
    desc: "Create Ed25519, ECDSA or RSA key pairs as PEM, JWK and an OpenSSH public key, using your browser's crypto.",
    keywords: "rsa ecdsa ed25519 key pair generate pem jwk ssh public private keys",
    explain: "<p>Public key cryptography uses two keys: a private key you keep secret, and a public key you can share. Servers, JWT signing, SSH logins and webhooks all use them.</p><p>Keys are made with the Web Crypto API on this device and never sent anywhere. For your own SSH login, <code>ssh-keygen -t ed25519</code> is still the best choice, because it saves the private key with a passphrase. Use this for test keys, JWT signing in development, and learning.</p>",
    example: null,
    mount(body) {
      body.innerHTML = `
        <div class="toolbar">
          <label class="field" for="kpAlg">Algorithm <select id="kpAlg">${Object.keys(ALGS).map((k) => `<option value="${k}">${ALGS[k][0]}</option>`).join("")}</select></label>
          <button class="btn primary" type="button" id="kpGo">${DP.icon("refresh")}Generate</button>
          <span class="dim" data-note></span>
        </div>
        <div data-msg></div>
        <div class="panes two">
          <div class="pane"><div class="pane-head"><h2>Public key</h2><span class="grow"></span><span data-pc></span></div><pre class="code-out short" data-pub tabindex="0"></pre><div data-ssh></div></div>
          <div class="pane"><div class="pane-head"><h2>Private key</h2><span class="pill warn sm">keep secret</span><span class="grow"></span><span data-kc></span></div><pre class="code-out short" data-priv tabindex="0"></pre></div>
        </div>
        <div class="pane"><div class="pane-head"><h2>Public key as JWK</h2><span class="grow"></span><span data-jc></span></div><pre class="code-out short" data-jwk tabindex="0"></pre></div>`;
      let PUB = "", PRIV = "", JWK = "";
      $("[data-pc]", body).appendChild(u.copyBtn(() => PUB, "Copy public key"));
      $("[data-kc]", body).appendChild(u.copyBtn(() => PRIV, "Copy private key"));
      $("[data-jc]", body).appendChild(u.copyBtn(() => JWK, "Copy JWK"));
      async function run() {
        const k = $("#kpAlg", body).value, A = ALGS[k];
        $("[data-note]", body).textContent = A[2];
        $("[data-msg]", body).innerHTML = "";
        if (!crypto.subtle) { $("[data-msg]", body).innerHTML = DP.ui.msg({ t: "bad", text: "Key generation needs a secure page (https or localhost)." }); return; }
        $("[data-pub]", body).innerHTML = '<span class="ph">Generating…</span>'; $("[data-priv]", body).textContent = "";
        try {
          const pair = await crypto.subtle.generateKey(A[1], true, ["sign", "verify"]);
          PUB = pem(await crypto.subtle.exportKey("spki", pair.publicKey), "PUBLIC KEY");
          PRIV = pem(await crypto.subtle.exportKey("pkcs8", pair.privateKey), "PRIVATE KEY");
          JWK = JSON.stringify(Object.assign(await crypto.subtle.exportKey("jwk", pair.publicKey), { use: "sig", kid: u.toHex(crypto.getRandomValues(new Uint8Array(4))) }), null, 2);
          $("[data-pub]", body).textContent = PUB; $("[data-priv]", body).textContent = PRIV; $("[data-jwk]", body).innerHTML = u.hlJSON(JWK);
          const ssh = await sshPub(k, pair.publicKey);
          const box = $("[data-ssh]", body); box.innerHTML = ""; box.appendChild(DP.ui.rows([{ k: "OpenSSH public", v: ssh.line, sub: "For authorized_keys or GitHub" }, { k: "Fingerprint", v: ssh.fp }]));
        } catch (e) { $("[data-pub]", body).textContent = ""; $("[data-msg]", body).innerHTML = DP.ui.msg({ t: "bad", text: `${A[0]} is not supported in this browser. Try ECDSA P-256 or RSA.` }); }
      }
      $("#kpAlg", body).addEventListener("change", run); $("#kpGo", body).addEventListener("click", run);
      return { run, copy: () => PUB, get: () => "", set: () => run(), focus: () => $("#kpGo", body).focus(), clear: run };
    }
  });
})();
