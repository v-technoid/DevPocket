/* Secure random tokens: API keys, secrets, session IDs */
(function () {
  const u = DP.u;
  const ALPHA = { an: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", lower: "abcdefghijklmnopqrstuvwxyz0123456789", b58: "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz" };
  function make(o) {
    const n = u.clamp(+o.bytes || 32, 8, 128);
    const bytes = crypto.getRandomValues(new Uint8Array(n));
    let body;
    if (o.fmt === "hex") body = u.toHex(bytes);
    else if (o.fmt === "b64url") body = u.bytesToB64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    else if (o.fmt === "b64") body = u.bytesToB64(bytes);
    else { const a = ALPHA[o.fmt]; const len = Math.ceil((n * 8) / Math.log2(a.length)); body = ""; while (body.length < len) { const r = crypto.getRandomValues(new Uint8Array(len * 2)); for (const b of r) { if (b < 256 - (256 % a.length) && body.length < len) body += a[b % a.length]; } } }
    return (o.prefix || "") + body;
  }
  DP.register({
    id: "api-key", cat: "security", icon: "apikey", name: "Secret Generator", short: "API keys and secrets",
    desc: "Generate random API keys, JWT secrets, session IDs and webhook secrets in hex, Base64 or prefixed styles.",
    keywords: "api key token secret random generate session webhook hex base64 crypto",
    explain: "<p>API keys, session IDs, JWT signing secrets and webhook secrets must be impossible to guess. That means at least 128 bits (16 bytes) from a secure random source, never <code>Math.random()</code>.</p><p>Add a prefix like <code>sk_live_</code> so keys are easy to recognise in logs and easy for secret scanners like GitHub's to catch if they leak. 32 bytes is a strong default.</p>",
    example: { opts: { fmt: "b58", bytes: 32, prefix: "dp_live_", count: 5 } },
    transform: {
      input: false, generate: "Generate", outputLabel: "Secrets",
      options: [
        { id: "fmt", type: "select", label: "Format", choices: [["hex", "Hex"], ["b64url", "Base64 URL safe"], ["b64", "Base64"], ["an", "Letters and digits"], ["lower", "Lowercase and digits"], ["b58", "Base58, no look alikes"]], value: "b64url" },
        { id: "bytes", type: "select", label: "Strength", choices: [["16", "16 bytes, 128 bits"], ["24", "24 bytes, 192 bits"], ["32", "32 bytes, 256 bits"], ["64", "64 bytes, 512 bits"]], value: "32" },
        { id: "prefix", type: "text", label: "Prefix", value: "", placeholder: "sk_live_", mono: true },
        { id: "count", type: "number", label: "How many", value: 5, min: 1, max: 50 }
      ],
      run(_, o) {
        if (!crypto.getRandomValues) return { msg: { t: "bad", text: "This browser has no secure random generator." } };
        const list = Array.from({ length: u.clamp(+o.count || 1, 1, 50) }, () => make(o));
        return { out: list.join("\n"), copy: list[0], meta: `${+o.bytes * 8} bits each · ${list[0].length} characters`, rows: [{ k: "Env line", v: `API_SECRET=${list[0]}` }, { k: "Node one liner", v: `node -e "console.log(require('crypto').randomBytes(${o.bytes}).toString('${o.fmt === "hex" ? "hex" : "base64url"}'))"`, sub: "The same thing in a terminal" }, { k: "OpenSSL", v: `openssl rand -${o.fmt === "hex" ? "hex" : "base64"} ${o.bytes}` }] };
      }
    }
  });
})();
