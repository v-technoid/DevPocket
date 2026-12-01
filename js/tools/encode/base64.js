/* Base64 encode and decode, UTF-8 safe, with file to data URI support */
(function () {
  const u = DP.u;
  const looksB64 = (s) => s.length >= 12 && s.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(s) && !/^\d+$/.test(s) && !/^[a-f0-9]+$/i.test(s);
  const readable = (s) => { try { const t = u.dec.decode(u.b64ToBytes(s)); return !/\uFFFD/.test(t) && /^[\x09\x0A\x0D\x20-\x7E\u00A0-\uFFFF]*$/.test(t); } catch (e) { return false; } };

  DP.register({
    id: "base64", cat: "encode", icon: "base64", name: "Base64", short: "Base64",
    desc: "Encode text or files to Base64 and decode it back. Handles emoji, Tamil, Hindi and every other script.",
    keywords: "base64 encode decode btoa atob data uri file basic auth",
    explain: "<p>Base64 turns any data into plain letters and digits so it can travel safely inside JSON, emails, HTTP headers and URLs. You see it in Basic auth headers, data URIs for small images, and Kubernetes secrets.</p><p>It is <b>not encryption</b>. Anyone can decode it. Drop any file on the input to get a data URI.</p>",
    example: { input: "Hello from Coimbatore! வணக்கம் 🚀", opts: { dir: "enc" } },
    detect(s) {
      if (s.startsWith("data:") && s.includes(";base64,")) return { score: 86, why: "A Base64 data URI", sub: "Decode it or see its type and size", value: { input: s, opts: { dir: "dec" } } };
      if (/^Basic\s+[A-Za-z0-9+/=]+$/.test(s)) return { score: 90, why: "A Basic auth header", sub: "Decode the username and password", value: { input: s.replace(/^Basic\s+/, ""), opts: { dir: "dec" } } };
      if (looksB64(s.replace(/\s+/g, ""))) { const r = readable(s.replace(/\s+/g, "")); return { score: r ? 87 : 55, why: r ? "Base64 that decodes to text" : "Looks like Base64", sub: "Decode it", value: { input: s, opts: { dir: "dec" } } }; }
      return null;
    },
    transform: {
      input: { label: "Input", placeholder: "Type text, paste Base64, or drop a file", drop: "dataurl" },
      swap: "dir",
      options: [
        { id: "dir", type: "seg", label: "Direction", choices: [["enc", "Encode"], ["dec", "Decode"]], value: "enc" },
        { id: "url", type: "check", label: "URL safe alphabet", value: false },
        { id: "wrap", type: "check", label: "Wrap at 76 characters", value: false }
      ],
      run(src, o) {
        if (src.startsWith("data:")) {
          const m = /^data:([^;,]*)(;base64)?,(.*)$/s.exec(src);
          if (m) {
            const raw = m[2] ? m[3] : u.bytesToB64(u.enc.encode(decodeURIComponent(m[3])));
            const size = Math.floor((raw.length * 3) / 4) - (raw.endsWith("==") ? 2 : raw.endsWith("=") ? 1 : 0);
            let text = null;
            if (/^text\/|json|xml|svg|javascript/.test(m[1] || "text/plain")) { try { text = u.dec.decode(u.b64ToBytes(raw)); } catch (e) {} }
            return {
              rows: [{ k: "Type", v: m[1] || "text/plain" }, { k: "Size", v: u.bytes(size), copy: false }, { k: "Base64 only", v: raw.length > 4000 ? raw.slice(0, 4000) + "…" : raw, sub: raw.length > 4000 ? "Shortened here. Copy gets the full value." : "" }, { k: "Data URI", v: src.length > 300 ? src.slice(0, 300) + "…" : src }].map((r, i) => (i === 2 ? Object.assign(r, { v: raw, html: u.esc(raw.slice(0, 600)) + (raw.length > 600 ? "…" : "") }) : i === 3 ? Object.assign(r, { v: src, html: u.esc(src.slice(0, 200)) + (src.length > 200 ? "…" : "") }) : r)),
              out: text != null ? text : undefined,
              copy: raw,
              html: /^image\//.test(m[1]) ? `<div class="img-preview"><img src="${u.attr(src)}" alt="Preview of the decoded image"></div>` : "",
              msg: { t: "ok", text: "This is a data URI. Its parts are shown on the right." }
            };
          }
        }
        if (o.dir === "enc") {
          let r = u.bytesToB64(u.enc.encode(src));
          if (o.url) r = r.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
          if (o.wrap) r = r.replace(/(.{76})/g, "$1\n");
          return { out: r, meta: u.bytes(u.enc.encode(src).length) + " → " + u.bytes(r.length) };
        }
        const raw = src.trim().replace(/^Basic\s+/, "");
        if (!/^[A-Za-z0-9+/=_\-\s]+$/.test(raw)) return { msg: { t: "bad", html: "<b>This is not valid Base64.</b> Base64 only uses A to Z, a to z, 0 to 9, plus, slash and equals signs. Check for stray characters." } };
        let bytes;
        try { bytes = u.b64ToBytes(raw); } catch (e) { return { msg: { t: "bad", html: "<b>This is not valid Base64.</b> The length looks wrong. A character may be missing at the end." } }; }
        const text = new TextDecoder("utf-8").decode(bytes);
        const bad = (text.match(/\uFFFD/g) || []).length;
        const basic = /^[^:\s]+:.+$/.test(text) && !text.includes("\n");
        return {
          out: text, meta: u.bytes(bytes.length),
          msg: bad ? { t: "warn", html: "<b>This looks like binary data</b>, such as an image or a zip file, so some bytes cannot be shown as text." } : basic ? { t: "warn", html: `<b>Looks like Basic auth credentials.</b> Username <code>${u.esc(text.split(":")[0])}</code>. Anyone with this header can sign in, so treat it like a password.` } : null
        };
      }
    }
  });
})();
