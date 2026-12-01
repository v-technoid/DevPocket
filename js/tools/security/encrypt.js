/* Text encryption with a password: AES-256-GCM, key from PBKDF2-SHA256 */
(function () {
  const u = DP.u;
  const ITER = 310000, MAGIC = "DP1:";
  async function key(pass, salt) {
    const base = await crypto.subtle.importKey("raw", u.enc.encode(pass), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: ITER, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  async function encrypt(text, pass) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key(pass, salt), u.enc.encode(text)));
    const all = new Uint8Array(28 + ct.length); all.set(salt); all.set(iv, 16); all.set(ct, 28);
    return MAGIC + u.bytesToB64(all);
  }
  async function decrypt(blob, pass) {
    const raw = u.b64ToBytes(blob.trim().replace(MAGIC, ""));
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: raw.slice(16, 28) }, await key(pass, raw.slice(0, 16)), raw.slice(28));
    return u.dec.decode(pt);
  }
  DP.register({
    id: "encrypt", cat: "security", icon: "encrypt", name: "Text Encryptor", short: "encrypting text",
    desc: "Lock a note, token or config with a password using AES-256. Decrypt it later on any device with DevPocket.",
    keywords: "encrypt decrypt aes password secret note cipher pbkdf2 gcm",
    explain: "<p>Sometimes you need to send a password, an API key or a private note through a channel you do not fully trust. Encrypt it here, send the result, and share the password another way, like a phone call.</p><p>It uses AES-256-GCM, the same cipher banks and messaging apps use, with a key stretched from your password by PBKDF2 (310,000 rounds) so guessing is slow. Each result has a random salt, so encrypting the same text twice gives different output. <b>If you lose the password, the text cannot be recovered.</b></p>",
    example: { input: "DATABASE_URL=postgres://orders:s3cr3t@db.internal:5432/orders", opts: { mode: "enc", pass: "correct-horse-battery" } },
    detect(s) { return s.startsWith(MAGIC) ? { score: 98, why: "DevPocket encrypted text", sub: "Decrypt it with the password", value: { input: s, opts: { mode: "dec" } } } : null; },
    transform: {
      input: { label: "Text", placeholder: "Type the secret, or paste text starting with DP1:", private: true },
      swap: "mode", slow: true, outputLabel: "Result",
      options: [
        { id: "mode", type: "seg", label: "Mode", choices: [["enc", "Encrypt"], ["dec", "Decrypt"]], value: "enc" },
        { id: "pass", type: "text", label: "Password", value: "", placeholder: "Pick a long password", wide: true, persist: false }
      ],
      async run(src, o) {
        if (!crypto.subtle) return { msg: { t: "bad", text: "Encryption needs a secure page (https or localhost)." } };
        if (!o.pass) return { msg: { t: "info", text: "Type a password above. It is never saved." } };
        if (o.mode === "enc") {
          const out = await encrypt(src, o.pass);
          return { out, meta: u.bytes(out.length), msg: o.pass.length < 12 ? { t: "warn", text: "Short passwords are easy to guess. Use 12 or more characters, or four random words." } : { t: "ok", text: "Encrypted with AES-256-GCM. Share the password separately." } };
        }
        try { return { out: await decrypt(src, o.pass), msg: { t: "ok", text: "Decrypted. The text was not changed since it was encrypted." } }; }
        catch (e) { return { msg: { t: "bad", html: "<b>Could not decrypt.</b> The password is wrong, or the text was changed or cut short." } }; }
      }
    }
  });
})();
