/* cURL to code: fetch, axios, Python requests, Go and PHP */
(function () {
  const u = DP.u;
  const SAMPLE = `curl -X POST 'https://api.acme.dev/v1/orders?notify=true' \\
  -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.demo.token' \\
  -H 'Content-Type: application/json' \\
  -d '{"customer":"user_4821","items":[{"sku":"KB-87","qty":1}],"coupon":"DIWALI"}'`;
  function shellSplit(s) {
    const out = []; let cur = "", q = null, has = false;
    s = s.replace(/\\\r?\n/g, " ").replace(/\^\r?\n/g, " ");
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (q) { if (c === q) q = null; else if (c === "\\" && q === '"' && /["\\$`]/.test(s[i + 1])) cur += s[++i]; else cur += c; continue; }
      if (c === "'" || c === '"') { q = c; has = true; continue; }
      if (c === "$" && s[i + 1] === "'") { q = "'"; has = true; i++; continue; }
      if (c === "\\" && i + 1 < s.length) { cur += s[++i]; has = true; continue; }
      if (/\s/.test(c)) { if (cur || has) out.push(cur); cur = ""; has = false; continue; }
      cur += c; has = true;
    }
    if (cur || has) out.push(cur);
    return out;
  }
  function parse(cmd) {
    const t = shellSplit(cmd.trim());
    if (t[0] !== "curl") throw new Error("The command should start with curl");
    const r = { method: null, url: "", headers: {}, data: null, form: [], user: null, notes: [] };
    for (let i = 1; i < t.length; i++) {
      const a = t[i], nx = () => t[++i];
      if (a === "-X" || a === "--request") r.method = nx().toUpperCase();
      else if (a === "-H" || a === "--header") { const h = nx(), k = h.indexOf(":"); if (k > 0) r.headers[h.slice(0, k).trim()] = h.slice(k + 1).trim(); }
      else if (/^(-d|--data|--data-raw|--data-binary|--data-ascii)$/.test(a)) r.data = (r.data ? r.data + "&" : "") + nx();
      else if (a === "--data-urlencode") { const d = nx(), k = d.indexOf("="); r.data = (r.data ? r.data + "&" : "") + (k > 0 ? d.slice(0, k) + "=" + encodeURIComponent(d.slice(k + 1)) : encodeURIComponent(d)); }
      else if (a === "--json") { r.data = nx(); r.headers["Content-Type"] = r.headers["Content-Type"] || "application/json"; r.headers.Accept = r.headers.Accept || "application/json"; }
      else if (a === "-F" || a === "--form") r.form.push(nx());
      else if (a === "-u" || a === "--user") r.user = nx();
      else if (a === "-A" || a === "--user-agent") r.headers["User-Agent"] = nx();
      else if (a === "-b" || a === "--cookie") r.headers.Cookie = nx();
      else if (a === "-e" || a === "--referer") r.headers.Referer = nx();
      else if (a === "-G" || a === "--get") r.forceGet = true;
      else if (a === "--url") r.url = nx();
      else if (/^(-k|--insecure)$/.test(a)) r.notes.push("--insecure skips TLS checks. The code below verifies certificates, which is safer.");
      else if (/^(-L|--location|-s|--silent|-S|--show-error|-v|--verbose|-i|--include|--compressed|-f|--fail|-sS|-sL|-fsSL)$/.test(a)) {}
      else if (/^(-o|--output|-m|--max-time|--connect-timeout|-w|--write-out|--retry)$/.test(a)) nx();
      else if (!a.startsWith("-") && !r.url) r.url = a;
    }
    if (!r.url) throw new Error("No URL found");
    if (!/^https?:\/\//i.test(r.url)) r.url = "http://" + r.url;
    if (r.forceGet && r.data) { r.url += (r.url.includes("?") ? "&" : "?") + r.data; r.data = null; }
    if (r.user) r.headers.Authorization = "Basic " + u.bytesToB64(u.enc.encode(r.user));
    r.method = r.method || (r.data || r.form.length ? "POST" : "GET");
    if (r.data && !Object.keys(r.headers).some((h) => h.toLowerCase() === "content-type")) r.headers["Content-Type"] = "application/x-www-form-urlencoded";
    r.json = null; try { if (r.data && /json/i.test(Object.entries(r.headers).find(([k]) => k.toLowerCase() === "content-type")[1])) r.json = JSON.parse(r.data); } catch (e) {}
    return r;
  }
  const q = (s) => JSON.stringify(s);
  const indentJSON = (v, pad) => JSON.stringify(v, null, 2).replace(/\n/g, "\n" + pad);
  const GEN = {
    fetch(r) {
      const opts = [`  method: ${q(r.method)}`];
      const hk = Object.keys(r.headers).filter((k) => !(r.form.length && k.toLowerCase() === "content-type"));
      if (hk.length) opts.push(`  headers: {\n${hk.map((k) => `    ${q(k)}: ${q(r.headers[k])}`).join(",\n")}\n  }`);
      let pre = "";
      if (r.form.length) { pre = `const form = new FormData();\n${r.form.map((f) => { const [k, v] = [f.slice(0, f.indexOf("=")), f.slice(f.indexOf("=") + 1)]; return v.startsWith("@") ? `form.append(${q(k)}, fileInput.files[0]); // was ${v}` : `form.append(${q(k)}, ${q(v)});`; }).join("\n")}\n\n`; opts.push("  body: form"); }
      else if (r.json) opts.push(`  body: JSON.stringify(${indentJSON(r.json, "  ")})`);
      else if (r.data) opts.push(`  body: ${q(r.data)}`);
      return `${pre}const res = await fetch(${q(r.url)}, {\n${opts.join(",\n")}\n});\n\nif (!res.ok) throw new Error(\`HTTP \${res.status}\`);\nconst data = await res.json();\nconsole.log(data);`;
    },
    axios(r) {
      const lines = [`  method: ${q(r.method.toLowerCase())}`, `  url: ${q(r.url)}`];
      const hk = Object.keys(r.headers);
      if (hk.length) lines.push(`  headers: {\n${hk.map((k) => `    ${q(k)}: ${q(r.headers[k])}`).join(",\n")}\n  }`);
      if (r.json) lines.push(`  data: ${indentJSON(r.json, "  ")}`); else if (r.data) lines.push(`  data: ${q(r.data)}`);
      return `import axios from "axios";\n\nconst { data } = await axios({\n${lines.join(",\n")}\n});\nconsole.log(data);`;
    },
    python(r) {
      const py = (v) => JSON.stringify(v, null, 4).replace(/\btrue\b/g, "True").replace(/\bfalse\b/g, "False").replace(/\bnull\b/g, "None");
      const hk = Object.keys(r.headers).filter((k) => !(r.json && k.toLowerCase() === "content-type"));
      let s = "import requests\n\n";
      if (hk.length) s += `headers = {\n${hk.map((k) => `    ${q(k)}: ${q(r.headers[k])},`).join("\n")}\n}\n\n`;
      if (r.json) s += `payload = ${py(r.json)}\n\n`;
      const args = [q(r.url)]; if (hk.length) args.push("headers=headers");
      if (r.json) args.push("json=payload"); else if (r.data) args.push(`data=${q(r.data)}`);
      if (r.form.length) args.push(`files={${r.form.map((f) => { const k = f.slice(0, f.indexOf("=")), v = f.slice(f.indexOf("=") + 1); return v.startsWith("@") ? `${q(k)}: open(${q(v.slice(1))}, "rb")` : `${q(k)}: (None, ${q(v)})`; }).join(", ")}}`);
      args.push("timeout=30");
      return s + `response = requests.${r.method.toLowerCase()}(${args.join(", ")})\nresponse.raise_for_status()\nprint(response.json())`;
    },
    go(r) {
      const body = r.data ? `strings.NewReader(${"`" + r.data.replace(/`/g, "` + \"`\" + `") + "`"})` : "nil";
      return `package main\n\nimport (\n\t"fmt"\n\t"io"\n\t"net/http"\n${r.data ? '\t"strings"\n' : ""})\n\nfunc main() {\n\treq, err := http.NewRequest(${q(r.method)}, ${q(r.url)}, ${body})\n\tif err != nil {\n\t\tpanic(err)\n\t}\n${Object.keys(r.headers).map((k) => `\treq.Header.Set(${q(k)}, ${q(r.headers[k])})`).join("\n")}\n\n\tres, err := http.DefaultClient.Do(req)\n\tif err != nil {\n\t\tpanic(err)\n\t}\n\tdefer res.Body.Close()\n\tbody, _ := io.ReadAll(res.Body)\n\tfmt.Println(res.Status, string(body))\n}`;
    },
    php(r) {
      const sq = (s) => "'" + String(s).replace(/\\/g, "\\\\").replace(/'/g, "\\'") + "'";
      return `<?php\n$ch = curl_init(${sq(r.url)});\ncurl_setopt_array($ch, [\n    CURLOPT_RETURNTRANSFER => true,\n    CURLOPT_CUSTOMREQUEST => ${sq(r.method)},\n    CURLOPT_HTTPHEADER => [\n${Object.keys(r.headers).map((k) => `        ${sq(k + ": " + r.headers[k])},`).join("\n")}\n    ],\n${r.data ? `    CURLOPT_POSTFIELDS => ${sq(r.data)},\n` : ""}]);\n$response = curl_exec($ch);\ncurl_close($ch);\necho $response;`;
    }
  };
  DP.register({
    id: "curl", cat: "format", icon: "curl", name: "cURL to Code", short: "cURL conversion",
    desc: "Paste a cURL command from API docs or the browser's network tab and get fetch, axios, Python, Go or PHP code.",
    keywords: "curl convert code fetch axios python requests go php http request api",
    explain: "<p>API docs and the browser's network tab (right click a request, then <b>Copy as cURL</b>) give you requests as <code>curl</code> commands. Turning them into code by hand means retyping every header and escaping the body.</p><p>Paste the command and pick a language. Headers, JSON bodies, form uploads, Basic auth and query strings are carried over. Line continuations from bash and Windows are handled.</p>",
    example: { input: SAMPLE },
    detect(s) { return /^curl\s/.test(s) ? { score: 96, why: "A cURL command", sub: "Turn it into code" } : null; },
    transform: {
      input: { label: "cURL command", placeholder: "curl -X POST https://… -H 'Content-Type: application/json' -d '{…}'", size: "mid", tabs: false },
      outputLabel: "Code",
      options: [{ id: "lang", type: "seg", label: "Language", choices: [["fetch", "fetch"], ["axios", "axios"], ["python", "Python"], ["go", "Go"], ["php", "PHP"]], value: "fetch" }],
      run(src, o) {
        let r; try { r = parse(src); } catch (e) { return { msg: { t: "bad", text: e.message + "." } }; }
        return { out: GEN[o.lang](r), meta: `${r.method} · ${Object.keys(r.headers).length} headers${r.data ? " · body" : ""}`, msg: r.notes.length ? { t: "warn", text: r.notes.join(" ") } : null };
      }
    }
  });
})();
