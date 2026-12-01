/* JSON and YAML, both directions, using the bundled js-yaml library */
(function () {
  const u = DP.u;
  const SAMPLE_YAML = `# Deployment config
service: orders-api
replicas: 3
image:
  repository: ghcr.io/acme/orders
  tag: "2.14.0"
env:
  - name: DB_HOST
    value: db.internal
  - name: LOG_LEVEL
    value: info
resources:
  limits: { cpu: 500m, memory: 512Mi }
healthcheck:
  path: /healthz
  intervalSeconds: 15`;

  DP.register({
    id: "yaml", cat: "format", icon: "yaml", name: "JSON ⇄ YAML", short: "YAML",
    desc: "Convert JSON to YAML and YAML to JSON for Kubernetes, Docker Compose and CI files.",
    keywords: "yaml yml json convert kubernetes compose config",
    explain: "<p>YAML is a config format that uses indentation instead of brackets. Kubernetes, Docker Compose, GitHub Actions and many CI tools use it.</p><p>Convert YAML to JSON to check its structure or feed it to a script. Convert JSON to YAML when a tool wants a config file. Indentation errors in YAML are reported with the line number.</p>",
    example: { input: SAMPLE_YAML, opts: { dir: "y2j" } },
    detect(s) {
      if (/^[\[{]/.test(s)) return null;
      const lines = s.split("\n").filter((l) => l.trim() && !l.trim().startsWith("#"));
      const kv = lines.filter((l) => /^\s*-?\s*[\w"'.-]+:(\s|$)/.test(l)).length;
      if (lines.length >= 2 && kv / lines.length > 0.6) return { score: 64, why: "Looks like YAML", sub: "Convert it to JSON", value: { input: s, opts: { dir: "y2j" } } };
      return null;
    },
    transform: {
      input: { label: "Input", placeholder: "Paste JSON or YAML", drop: "text" },
      swap: "dir",
      options: [
        { id: "dir", type: "seg", label: "Direction", choices: [["j2y", "JSON → YAML"], ["y2j", "YAML → JSON"]], value: "y2j" },
        { id: "indent", type: "select", label: "Indent", choices: [["2", "2 spaces"], ["4", "4 spaces"]], value: "2" }
      ],
      run(src, o) {
        if (!window.jsyaml) return { msg: { t: "bad", text: "The YAML library did not load." } };
        try {
          if (o.dir === "j2y") {
            const v = JSON.parse(src);
            return { out: jsyaml.dump(v, { indent: +o.indent, lineWidth: 120, noRefs: true }), meta: "YAML", msg: { t: "ok", text: "Converted to YAML." } };
          }
          const docs = jsyaml.loadAll(src);
          const v = docs.length === 1 ? docs[0] : docs;
          return { out: JSON.stringify(v, null, +o.indent), lang: "json", meta: docs.length > 1 ? docs.length + " documents" : "JSON", msg: { t: "ok", text: docs.length > 1 ? `Found ${docs.length} YAML documents, shown as an array.` : "Valid YAML." } };
        } catch (e) {
          if (e.mark) return { msg: { t: "bad", html: `<b>Problem on line ${e.mark.line + 1}, column ${e.mark.column + 1}.</b> ${u.esc(e.reason || e.message)}. YAML is strict about indentation, so check that nested items line up with spaces, not tabs.` } };
          return { msg: { t: "bad", html: `<b>This is not valid ${o.dir === "j2y" ? "JSON" : "YAML"}.</b> ${u.esc(e.message)}` } };
        }
      }
    }
  });
})();
