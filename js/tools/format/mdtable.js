/* Markdown table generator from CSV, TSV or pasted spreadsheet cells */
(function () {
  const u = DP.u;
  function parseRows(src) {
    const lines = src.replace(/\r/g, "").split("\n").filter((l) => l.trim());
    const delim = lines[0].includes("\t") ? "\t" : lines[0].includes("|") ? "|" : lines[0].split(";").length > lines[0].split(",").length ? ";" : ",";
    return { delim, rows: lines.map((l) => {
      if (delim === "|") return l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const out = []; let f = "", q = false;
      for (let i = 0; i < l.length; i++) { const c = l[i]; if (q) { if (c === '"' && l[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; } else if (c === '"' && !f) q = true; else if (c === delim) { out.push(f.trim()); f = ""; } else f += c; }
      out.push(f.trim()); return out;
    }).filter((r) => !r.every((c) => /^:?-{3,}:?$/.test(c))) };
  }
  const w = (s) => Array.from(s).reduce((n, ch) => n + (/[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦]|\p{Extended_Pictographic}/u.test(ch) ? 2 : 1), 0);
  DP.register({
    id: "md-table", cat: "format", icon: "mdtable", name: "Markdown Table", short: "Markdown tables",
    desc: "Turn CSV, TSV or cells copied from Excel or Sheets into a neat, aligned Markdown table.",
    keywords: "markdown table csv tsv excel sheets github readme generator align",
    explain: "<p>Markdown tables are fiddly to type by hand: every row needs pipes and the header needs a dashed line. Copy cells straight from Excel or Google Sheets (they paste as tabs), or paste CSV.</p><p>The output is padded so columns line up in plain text too, which makes README diffs easier to review. Choose alignment per table, and pipes inside cells are escaped.</p>",
    example: { input: "Tool\tCategory\tWorks offline\tSize\nJSON Formatter\tFormat\tYes\t6 KB\nJWT Decoder\tEncode\tYes\t7 KB\nCron Explainer\tTime\tYes\t9 KB" },
    transform: {
      input: { label: "CSV or cells", placeholder: "Paste cells from a spreadsheet, or CSV", drop: "text", tabs: false },
      outputLabel: "Markdown",
      options: [
        { id: "align", type: "seg", label: "Align", choices: [["left", "Left"], ["center", "Center"], ["right", "Right"]], value: "left" },
        { id: "pad", type: "check", label: "Line up columns", value: true },
        { id: "header", type: "check", label: "First row is the header", value: true }
      ],
      run(src, o) {
        const { rows, delim } = parseRows(src);
        if (!rows.length) return {};
        const n = Math.max(...rows.map((r) => r.length));
        let all = rows.map((r) => Array.from({ length: n }, (_, i) => (r[i] || "").replace(/\|/g, "\\|")));
        if (!o.header) all = [Array.from({ length: n }, (_, i) => "Column " + (i + 1))].concat(all);
        const widths = Array.from({ length: n }, (_, i) => Math.max(3, ...all.map((r) => w(r[i]))));
        const padTo = (s, len) => { const gap = len - w(s); if (!o.pad || gap <= 0) return s; return o.align === "right" ? " ".repeat(gap) + s : o.align === "center" ? " ".repeat(Math.floor(gap / 2)) + s + " ".repeat(Math.ceil(gap / 2)) : s + " ".repeat(gap); };
        const line = (r) => "| " + r.map((c, i) => padTo(c, widths[i])).join(" | ") + " |";
        const sep = "| " + widths.map((x) => { const d = "-".repeat(o.pad ? x : 3); return o.align === "center" ? ":" + d.slice(2) + ":" : o.align === "right" ? d.slice(1) + ":" : d; }).join(" | ") + " |";
        const out = [line(all[0]), sep].concat(all.slice(1).map(line)).join("\n");
        return { out, meta: `${all.length - 1} rows · ${n} columns · read as ${delim === "\t" ? "tabs" : delim === "|" ? "pipes" : delim === ";" ? "semicolons" : "commas"}`, html: `<h3 class="sub-h">${DP.icon("markdown")}Preview</h3><article class="md">${DP.markdown ? DP.markdown(out) : ""}</article>` };
      }
    }
  });
})();
