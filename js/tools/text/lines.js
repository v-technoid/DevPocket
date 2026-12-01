/* Line tools: sort, remove duplicates, trim, number, wrap with prefix and suffix */
(function () {
  const u = DP.u;
  const coll = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
  DP.register({
    id: "lines", cat: "text", icon: "lines", name: "Line Tools", short: "line tools",
    desc: "Sort lines, remove duplicates and blanks, trim spaces, number them, or wrap each one with text.",
    keywords: "sort lines unique dedupe duplicates trim blank shuffle reverse prefix suffix list",
    explain: "<p>Lists copied from spreadsheets, logs and terminals usually need cleaning before you can use them.</p><p>Remove duplicate emails, sort package names naturally (so <code>item2</code> comes before <code>item10</code>), drop blank lines, or turn a list into SQL values by adding <code>'</code> before and <code>',</code> after each line.</p>",
    example: { input: "banana\nApple\n  cherry  \napple\n\nitem10\nitem2\nbanana\nDate", opts: { sort: "natural", unique: true, trim: true, empty: true } },
    transform: {
      input: { label: "Lines", placeholder: "One item per line", drop: "text" },
      outputLabel: "Result",
      options: [
        { id: "sort", type: "select", label: "Sort", choices: [["none", "Keep order"], ["natural", "Natural A to Z"], ["az", "A to Z"], ["za", "Z to A"], ["len", "Shortest first"], ["rev", "Reverse order"], ["shuffle", "Shuffle"]], value: "natural" },
        { id: "unique", type: "check", label: "Remove duplicates", value: true },
        { id: "nocase", type: "check", label: "Ignore case", value: true },
        { id: "trim", type: "check", label: "Trim spaces", value: true },
        { id: "empty", type: "check", label: "Remove blank lines", value: true },
        { id: "num", type: "check", label: "Number lines", value: false },
        { id: "pre", type: "text", label: "Before", value: "", placeholder: "prefix", mono: true },
        { id: "suf", type: "text", label: "After", value: "", placeholder: "suffix", mono: true },
        { id: "join", type: "select", label: "Join with", choices: [["\\n", "New line"], [", ", "Comma"], [" ", "Space"], ["|", "Pipe"]], value: "\\n" }
      ],
      run(src, o) {
        let lines = src.split(/\r?\n/);
        const before = lines.length;
        if (o.trim) lines = lines.map((l) => l.trim());
        if (o.empty) lines = lines.filter((l) => l.trim() !== "");
        let dupes = 0;
        if (o.unique) { const seen = new Set(); lines = lines.filter((l) => { const k = o.nocase ? l.toLowerCase() : l; if (seen.has(k)) { dupes++; return false; } seen.add(k); return true; }); }
        const cmp = o.nocase ? (a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }) : (a, b) => (a < b ? -1 : a > b ? 1 : 0);
        if (o.sort === "natural") lines.sort(coll.compare);
        else if (o.sort === "az") lines.sort(cmp);
        else if (o.sort === "za") lines.sort((a, b) => cmp(b, a));
        else if (o.sort === "len") lines.sort((a, b) => a.length - b.length || coll.compare(a, b));
        else if (o.sort === "rev") lines.reverse();
        else if (o.sort === "shuffle") for (let i = lines.length - 1; i > 0; i--) { const j = u.rand(i + 1); [lines[i], lines[j]] = [lines[j], lines[i]]; }
        const w = String(lines.length).length;
        lines = lines.map((l, i) => (o.num ? String(i + 1).padStart(w, " ") + ". " : "") + o.pre + l + o.suf);
        const out = lines.join(o.join === "\\n" ? "\n" : o.join);
        return { out, meta: `${before} → ${lines.length} lines${dupes ? ` · ${dupes} duplicates removed` : ""}` };
      }
    }
  });
})();
