/* .env and JSON, both directions, with an option to hide secret values */
(function () {
  const u = DP.u;
  const SAMPLE = `# Orders API, local development
NODE_ENV=development
PORT=8080
DATABASE_URL="postgres://orders:s3cr3t@localhost:5432/orders"
REDIS_URL=redis://localhost:6379 # cache
JWT_SECRET='change-me-please'
STRIPE_API_KEY=sk_test_51Hx9fakeKey
FEATURE_NEW_CHECKOUT=true
export ALLOWED_ORIGINS=http://localhost:3000,https://acme.dev
GREETING="Hello\\nWorld"`;
  const SECRET = /(secret|token|password|passwd|pwd|api[_-]?key|private|credential|auth)/i;

  function parseEnv(src) {
    const out = {}, errors = [];
    const lines = src.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      let line = lines[i];
      if (!line.trim() || line.trim().startsWith("#")) continue;
      const m = /^\s*(?:export\s+)?([A-Za-z_][\w.-]*)\s*=\s*(.*)$/.exec(line);
      if (!m) { errors.push(i + 1); continue; }
      let [, key, val] = m;
      if (val.startsWith('"')) {
        let full = val.slice(1);
        while (!/(^|[^\\])"\s*(#.*)?$/.test(full) && i + 1 < lines.length) full += "\n" + lines[++i];
        full = full.replace(/"\s*(#.*)?$/, "");
        val = full.replace(/\\n/g, "\n").replace(/\\r/g, "\r").replace(/\\t/g, "\t").replace(/\\"/g, '"').replace(/\\\\/g, "\\");
      } else if (val.startsWith("'")) val = val.slice(1).replace(/'\s*(#.*)?$/, "");
      else val = val.replace(/\s+#.*$/, "").trim();
      out[key] = val;
    }
    return { out, errors };
  }
  const quote = (v) => (/^[\w./:@,+-]*$/.test(v) ? v : '"' + v.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n") + '"');
  function flatten(obj, prefix, out) {
    Object.keys(obj).forEach((k) => {
      const key = (prefix ? prefix + "__" : "") + k.replace(/[^\w]/g, "_").toUpperCase(), v = obj[k];
      if (v && typeof v === "object" && !Array.isArray(v)) flatten(v, key, out);
      else out[key] = Array.isArray(v) ? v.join(",") : v == null ? "" : String(v);
    });
    return out;
  }
  const typed = (v) => (v === "true" ? true : v === "false" ? false : /^-?\d+(\.\d+)?$/.test(v) && v.length < 16 ? Number(v) : v);

  DP.register({
    id: "env", cat: "format", icon: "env", name: ".env ⇄ JSON", short: ".env files",
    desc: "Convert .env files to JSON and back, and mask secrets before you share a config.",
    keywords: "env dotenv environment variables json config secrets",
    explain: "<p>A <code>.env</code> file holds settings as <code>KEY=value</code> lines. Node, Python, Docker and most frameworks read it at start up.</p><p>Convert it to JSON for a script or a cloud console, or turn JSON settings into a .env file. Turn on <b>Hide secrets</b> to replace passwords, tokens and keys with stars before you paste a config into a ticket or chat.</p>",
    example: { input: SAMPLE, opts: { dir: "e2j" } },
    detect(s) {
      const lines = s.split("\n").filter((l) => l.trim() && !l.trim().startsWith("#"));
      if (lines.length >= 2 && lines.every((l) => /^\s*(export\s+)?[A-Z_][A-Z0-9_]*=/.test(l))) return { score: 74, why: "Looks like a .env file", sub: "Convert it to JSON or hide its secrets", value: { input: s, opts: { dir: "e2j" } } };
      return null;
    },
    transform: {
      input: { label: "Input", placeholder: "Paste a .env file or JSON", drop: "text" },
      swap: "dir",
      options: [
        { id: "dir", type: "seg", label: "Direction", choices: [["e2j", ".env → JSON"], ["j2e", "JSON → .env"]], value: "e2j" },
        { id: "mask", type: "check", label: "Hide secrets", value: false },
        { id: "typed", type: "check", label: "Detect numbers and true/false", value: false }
      ],
      run(src, o) {
        const mask = (k, v) => (o.mask && SECRET.test(k) && v ? "********" : v);
        if (o.dir === "e2j") {
          const { out, errors } = parseEnv(src);
          const obj = {}; Object.keys(out).forEach((k) => (obj[k] = o.typed && !(o.mask && SECRET.test(k)) ? typed(out[k]) : mask(k, out[k])));
          const secrets = Object.keys(out).filter((k) => SECRET.test(k)).length;
          return { out: JSON.stringify(obj, null, 2), lang: "json", meta: Object.keys(obj).length + " variables", msg: errors.length ? { t: "warn", text: `Skipped line ${errors.join(", ")} because it is not KEY=value.` } : secrets && !o.mask ? { t: "warn", text: `${secrets} values look like secrets. Turn on Hide secrets before sharing.` } : { t: "ok", text: "Converted." } };
        }
        let obj;
        try { obj = JSON.parse(src); } catch (e) { return { msg: { t: "bad", text: "This is not valid JSON." } }; }
        const flat = flatten(obj, "", {});
        const out = Object.keys(flat).map((k) => `${k}=${quote(mask(k, flat[k]))}`).join("\n");
        return { out, meta: Object.keys(flat).length + " variables", msg: { t: "ok", text: "Nested keys are joined with a double underscore, like DB__HOST." } };
      }
    }
  });
})();
