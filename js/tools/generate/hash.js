/* Hash generator: MD5, SHA family and HMAC, with a compare box */
(function () {
  const u = DP.u, $ = u.$;
  const ALGS = ["MD5", "SHA-1", "SHA-256", "SHA-384", "SHA-512"];
  const toB64 = (hex) => u.bytesToB64(new Uint8Array(hex.match(/../g).map((h) => parseInt(h, 16))));
  DP.register({
    id: "hash", cat: "generate", icon: "hash", name: "Hash Generator", short: "hashing",
    desc: "Get MD5, SHA1, SHA256, SHA384 and SHA512 as you type, sign with HMAC, and compare with an expected value.",
    keywords: "hash md5 sha sha1 sha256 sha512 hmac checksum digest signature webhook",
    explain: "<p>A hash turns any input into a fixed length fingerprint. The same input always gives the same hash, and a tiny change gives a completely different one.</p><p>Use it to check a download against its published checksum, build cache keys, or verify a webhook with <b>HMAC</b>, which mixes in a secret key. MD5 and SHA1 are fine for checksums but <b>broken for security</b>. For passwords use bcrypt or Argon2.</p>",
    example: "The quick brown fox jumps over the lazy dog",
    detect(s) { const L = { 32: "MD5", 40: "SHA1", 64: "SHA256", 96: "SHA384", 128: "SHA512" }[s.length]; return L && /^[a-f0-9]+$/i.test(s) ? { score: 88, why: `Looks like a ${L} hash`, sub: "Compare it with the hash of your text" } : null; },
    mount(body, api) {
      body.innerHTML = `
        <div class="pane" data-inpane><div class="pane-head"><h2>Input</h2><span class="meta" data-bytes></span><span class="grow"></span><span class="drop-hint">${DP.icon("upload")}Drop a file</span></div>
          <textarea class="code short" id="hashIn" spellcheck="false" placeholder="Type or paste anything"></textarea></div>
        <div class="toolbar">
          <div class="seg" role="group" aria-label="Output format" data-fmt><button type="button" data-v="hex" aria-pressed="true">Hex</button><button type="button" data-v="b64" aria-pressed="false">Base64</button></div>
          <label class="check"><input type="checkbox" id="hashUp"> Uppercase</label>
          <label class="field wide" for="hashKey">HMAC key <input type="text" id="hashKey" class="mono" placeholder="Leave empty for plain hashes" autocomplete="off" spellcheck="false"></label>
          <label class="field wide" for="hashCmp">Compare <input type="text" id="hashCmp" class="mono" placeholder="Paste an expected hash" autocomplete="off" spellcheck="false"></label>
        </div>
        <div class="pane"><div class="pane-head"><h2 data-title>Hashes</h2><span class="grow"></span><span data-match class="pills"></span></div><div data-out></div></div>`;
      const inp = $("#hashIn", body);
      let values = {}, fileBytes = null, fmt = "hex", tok = 0;
      DP.ui.droppable($("[data-inpane]", body), (f) => {
        const r = new FileReader();
        r.onload = () => { fileBytes = new Uint8Array(r.result); inp.value = ""; inp.placeholder = `File: ${f.name} (${u.bytes(f.size)}). Type here to hash text instead.`; run(); };
        r.readAsArrayBuffer(f);
      });
      async function run() {
        const my = ++tok;
        const bytes = fileBytes && !inp.value ? fileBytes : u.enc.encode(inp.value);
        if (inp.value) { fileBytes = null; inp.placeholder = "Type or paste anything"; }
        $("[data-bytes]", body).textContent = u.bytes(bytes.length);
        const key = $("#hashKey", body).value;
        const res = {};
        if (key && crypto.subtle) {
          for (const a of ALGS.slice(1)) {
            try { const k = await crypto.subtle.importKey("raw", u.enc.encode(key), { name: "HMAC", hash: a }, false, ["sign"]); res["HMAC " + a] = u.toHex(await crypto.subtle.sign("HMAC", k, bytes)); } catch (e) {}
          }
        } else {
          res.MD5 = u.md5(bytes);
          if (crypto.subtle) for (const a of ALGS.slice(1)) { try { res[a] = u.toHex(await crypto.subtle.digest(a, bytes)); } catch (e) {} }
        }
        if (my !== tok) return;
        values = res;
        $("[data-title]", body).textContent = key ? "HMAC signatures" : "Hashes";
        const up = $("#hashUp", body).checked, cmp = $("#hashCmp", body).value.trim().toLowerCase();
        let matched = null;
        const rows = Object.keys(res).map((a) => {
          let v = fmt === "b64" ? toB64(res[a]) : res[a]; if (up && fmt === "hex") v = v.toUpperCase();
          const isMatch = cmp && (res[a] === cmp || toB64(res[a]).toLowerCase() === cmp);
          if (isMatch) matched = a;
          return { k: a.replace("-", ""), v, cls: isMatch ? "match" : "" };
        });
        if (!crypto.subtle) rows.push({ k: "Note", v: "SHA hashes need a secure page (https or localhost)", copy: false });
        const out = $("[data-out]", body); out.innerHTML = ""; out.appendChild(DP.ui.rows(rows));
        $("[data-match]", body).innerHTML = !cmp ? "" : matched ? `<span class="pill ok">${DP.icon("check")}Matches ${matched.replace("-", "")}</span>` : `<span class="pill bad">${DP.icon("x")}No match</span>`;
      }
      u.$$("[data-fmt] button", body).forEach((b) => b.addEventListener("click", () => { fmt = b.dataset.v; u.$$("[data-fmt] button", body).forEach((x) => x.setAttribute("aria-pressed", x === b)); run(); }));
      inp.addEventListener("input", () => { run(); api.remember(inp.value); });
      ["#hashUp", "#hashKey", "#hashCmp"].forEach((s) => $(s, body).addEventListener("input", run));
      return {
        run, copy: () => values["SHA-256"] || values["HMAC SHA-256"] || "",
        get: () => inp.value,
        set(v) { v = v == null ? "" : String(v); if (/^[a-f0-9]{32,128}$/i.test(v.trim()) && [32, 40, 64, 96, 128].includes(v.trim().length)) { $("#hashCmp", body).value = v.trim(); u.toast("Added to Compare. Now type or drop the original."); } else inp.value = v; run(); },
        focus: () => inp.focus(), clear: () => { inp.value = ""; fileBytes = null; $("#hashCmp", body).value = ""; run(); }
      };
    }
  });
})();
