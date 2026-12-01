/* Case converter: every naming style at once */
(function () {
  const u = DP.u, w = u.words, c = u.cap;
  const STYLES = [
    ["camelCase", (x) => x.map((s, i) => (i ? c(s) : s.toLowerCase())).join(""), "JavaScript variables"],
    ["PascalCase", (x) => x.map(c).join(""), "Classes and React components"],
    ["snake_case", (x) => x.map((s) => s.toLowerCase()).join("_"), "Python, Ruby, SQL columns"],
    ["CONSTANT_CASE", (x) => x.map((s) => s.toUpperCase()).join("_"), "Constants and env variables"],
    ["kebab-case", (x) => x.map((s) => s.toLowerCase()).join("-"), "URLs, CSS classes, file names"],
    ["Train-Case", (x) => x.map(c).join("-"), "HTTP headers"],
    ["dot.case", (x) => x.map((s) => s.toLowerCase()).join("."), "Config keys"],
    ["path/case", (x) => x.map((s) => s.toLowerCase()).join("/"), "Folders and routes"],
    ["Title Case", (x) => x.map(c).join(" "), "Headings"],
    ["Sentence case", (x) => x.map((s, i) => (i ? s.toLowerCase() : c(s))).join(" "), "Labels and buttons"],
    ["lower case", (x) => x.join(" ").toLowerCase(), ""],
    ["UPPER CASE", (x) => x.join(" ").toUpperCase(), ""]
  ];
  DP.register({
    id: "case", cat: "text", icon: "case", name: "Case Converter", short: "case conversion",
    desc: "Turn any phrase or identifier into camelCase, snake_case, PascalCase and nine more styles at once.",
    keywords: "case camel snake pascal kebab constant title upper lower convert naming",
    explain: "<p>Different languages and tools expect different naming styles. JavaScript variables use <code>camelCase</code>, Python and databases use <code>snake_case</code>, classes use <code>PascalCase</code>, URLs and CSS use kebab-case, and environment variables use <code>CONSTANT_CASE</code>.</p><p>Type a name in any style and copy whichever version you need. Several lines are converted line by line.</p>",
    example: "user profile imageURL",
    detect(s) { return /^[A-Za-z][A-Za-z0-9]*(?:[_\-.][A-Za-z0-9]+)+$|^[a-z]+(?:[A-Z][a-z0-9]+)+$|^[A-Z][a-z0-9]+(?:[A-Z][a-z0-9]+)+$/.test(s) && s.length < 80 ? { score: 66, why: "Looks like an identifier", sub: "Convert it to every naming style" } : null; },
    transform: {
      input: { label: "Input", placeholder: "Type a name, like get user by id or getUserById", size: "tiny" },
      layout: "stack", outputLabel: "Every style",
      run(src) {
        const lines = src.split("\n");
        return { rows: STYLES.map(([n, fn, sub]) => ({ k: n, v: lines.map((l) => fn(w(l))).join("\n"), sub })), meta: w(src).length + " words" };
      }
    }
  });
})();
