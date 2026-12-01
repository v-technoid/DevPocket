/* String escape and unescape for JSON, JavaScript, SQL, regex, shell and CSV */
(function () {
  function unescapeC(s) {
    return s.replace(/\\(u\{([0-9a-fA-F]+)\}|u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2})|([0-7]{1,3})|(.))/g, (m, all, cp, u4, x2, oct, ch) => {
      if (cp) return String.fromCodePoint(parseInt(cp, 16));
      if (u4) return String.fromCharCode(parseInt(u4, 16));
      if (x2) return String.fromCharCode(parseInt(x2, 16));
      if (oct) return oct === "0" ? "\0" : String.fromCharCode(parseInt(oct, 8));
      return { n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", v: "\v", 0: "\0" }[ch] != null ? { n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", v: "\v", 0: "\0" }[ch] : ch;
    });
  }
  const L = {
    json: { name: "JSON string", esc: (s) => JSON.stringify(s).slice(1, -1), un: (s) => JSON.parse('"' + s.replace(/(^|[^\\])"/g, '$1\\"') + '"') },
    js: { name: "JavaScript", esc: (s) => JSON.stringify(s).slice(1, -1).replace(/'/g, "\\'").replace(/`/g, "\\`").replace(/\$\{/g, "\\${"), un: unescapeC },
    java: { name: "Java, C#, Go", esc: (s) => JSON.stringify(s).slice(1, -1).replace(/\u2028/g, "\\u2028"), un: unescapeC },
    sql: { name: "SQL string", esc: (s) => s.replace(/'/g, "''"), un: (s) => s.replace(/''/g, "'") },
    regex: { name: "Regex literal", esc: (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&"), un: (s) => s.replace(/\\([.*+?^${}()|[\]\\/])/g, "$1") },
    shell: { name: "Shell (single quotes)", esc: (s) => "'" + s.replace(/'/g, "'\\''") + "'", un: (s) => s.replace(/^'|'$/g, "").replace(/'\\''/g, "'") },
    csv: { name: "CSV cell", esc: (s) => (/[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s), un: (s) => s.replace(/^"|"$/g, "").replace(/""/g, '"') }
  };
  DP.register({
    id: "escape", cat: "encode", icon: "escape", name: "String Escape", short: "string escaping",
    desc: "Escape text for JSON, JavaScript, SQL, regex, shell and CSV, or turn escaped strings back to plain text.",
    keywords: "escape unescape string json javascript sql regex shell csv quotes backslash",
    explain: "<p>Every language has characters that end a string or mean something special. A quote ends a string, and a backslash starts an escape like <code>\\n</code> for a new line.</p><p>Escape text before you paste it into code, a SQL query or a shell command. Unescape strings copied from logs, like <code>Line one\\nLine two</code>, to read them normally.</p>",
    example: { input: 'She said "it\'s done"\nPath: C:\\Users\\priya\\notes.txt\tTab here', opts: { dir: "esc", lang: "json" } },
    transform: {
      input: { label: "Input", placeholder: "Paste text to escape or an escaped string", tabs: false },
      swap: "dir",
      options: [
        { id: "dir", type: "seg", label: "Direction", choices: [["esc", "Escape"], ["un", "Unescape"]], value: "esc" },
        { id: "lang", type: "select", label: "For", choices: Object.keys(L).map((k) => [k, L[k].name]), value: "json" }
      ],
      run(src, o) {
        const l = L[o.lang];
        try { return { out: o.dir === "esc" ? l.esc(src) : l.un(src), meta: l.name }; }
        catch (e) { return { msg: { t: "bad", text: "This string has an escape sequence that is not valid for " + l.name + "." } }; }
      }
    }
  });
})();
