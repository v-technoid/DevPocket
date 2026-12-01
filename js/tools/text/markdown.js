/* Markdown preview with a small, safe renderer (no outside library) */
(function () {
  const u = DP.u;
  const SAMPLE = `# DevPocket

An **offline** toolbox for _everyday_ developer jobs.

## Quick start

1. Open \`index.html\` or host the folder anywhere
2. Press **Ctrl K** and type a tool name
3. Paste anything to let smart paste pick the tool

## Why offline?

> Tokens, logs and configs never leave your laptop.

| Tool | Category | Offline |
| --- | --- | :---: |
| JSON Formatter | Format | ✓ |
| JWT Decoder | Encode | ✓ |

- [x] No accounts
- [x] No tracking
- [ ] Your favourite tool next

\`\`\`bash
npx serve devpocket
\`\`\`

Read more on [the project page](https://example.com/devpocket).`;

  const safeUrl = (s) => (/^(https?:|mailto:|#|\/|\.\/|data:image\/)/i.test(s.trim()) ? s.trim() : "#");
  function inline(s) {
    const codes = [];
    s = s.replace(/`([^`]+)`/g, (m, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
    s = u.esc(s);
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)/g, (m, alt, src) => `<img alt="${alt}" src="${u.attr(safeUrl(src.replace(/&amp;/g, "&")))}">`);
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, href) => `<a href="${u.attr(safeUrl(href.replace(/&amp;/g, "&")))}" target="_blank" rel="noopener">${t}</a>`);
    s = s.replace(/\*\*([^*]+)\*\*|__([^_]+)__/g, (m, a, b) => `<strong>${a || b}</strong>`);
    s = s.replace(/(^|[^*\w])\*([^*\n]+)\*(?!\*)|(^|[^_\w])_([^_\n]+)_(?!\w)/g, (m, p1, a, p2, b) => `${p1 || p2 || ""}<em>${a || b}</em>`);
    s = s.replace(/~~([^~]+)~~/g, "<del>$1</del>");
    s = s.replace(/(^|\s)(https?:\/\/[^\s<]+)/g, (m, sp, url) => `${sp}<a href="${url}" target="_blank" rel="noopener">${url}</a>`);
    return s.replace(/\u0000(\d+)\u0000/g, (m, i) => `<code>${u.esc(codes[+i])}</code>`);
  }
  DP.markdown = function (src) {
    const lines = src.replace(/\r\n/g, "\n").split("\n"); let html = "", i = 0;
    const isTableSep = (l) => /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(l);
    const cells = (l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
    while (i < lines.length) {
      const l = lines[i];
      if (/^```/.test(l)) { const lang = l.slice(3).trim(); const buf = []; i++; while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]); i++; html += `<pre><code${lang ? ` class="lang-${u.attr(lang)}"` : ""}>${u.esc(buf.join("\n"))}</code></pre>`; continue; }
      if (/^#{1,6}\s/.test(l)) { const n = l.match(/^#+/)[0].length; html += `<h${n}>${inline(l.slice(n).trim())}</h${n}>`; i++; continue; }
      if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) { html += "<hr>"; i++; continue; }
      if (/^>\s?/.test(l)) { const buf = []; while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, "")); html += `<blockquote>${DP.markdown(buf.join("\n"))}</blockquote>`; continue; }
      if (l.includes("|") && lines[i + 1] && isTableSep(lines[i + 1])) {
        const head = cells(l), al = cells(lines[i + 1]).map((c) => (/^:-+:$/.test(c) ? "center" : /-+:$/.test(c) ? "right" : "")); i += 2;
        const rows = []; while (i < lines.length && lines[i].includes("|") && lines[i].trim()) rows.push(cells(lines[i++]));
        html += `<div class="table-wrap"><table><thead><tr>${head.map((h, k) => `<th${al[k] ? ` style="text-align:${al[k]}"` : ""}>${inline(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${head.map((_, k) => `<td${al[k] ? ` style="text-align:${al[k]}"` : ""}>${inline(r[k] || "")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
        continue;
      }
      if (/^\s*([-*+]|\d+[.)])\s+/.test(l)) {
        const ordered = /^\s*\d/.test(l); const items = [];
        while (i < lines.length && /^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*([-*+]|\d+[.)])\s+/, "")); i++; while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) items[items.length - 1] += " " + lines[i++].trim(); }
        html += `<${ordered ? "ol" : "ul"}>${items.map((it) => { const t = /^\[( |x)\]\s/i.exec(it); return t ? `<li class="task"><input type="checkbox" disabled${t[1] !== " " ? " checked" : ""}> ${inline(it.slice(4))}</li>` : `<li>${inline(it)}</li>`; }).join("")}</${ordered ? "ol" : "ul"}>`;
        continue;
      }
      if (!l.trim()) { i++; continue; }
      const buf = []; while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|```|>|\s*([-*+]|\d+[.)])\s)/.test(lines[i]) && !(lines[i].includes("|") && lines[i + 1] && isTableSep(lines[i + 1]))) buf.push(lines[i++]);
      html += `<p>${buf.map(inline).join("<br>")}</p>`;
    }
    return html;
  };
  DP.register({
    id: "markdown", cat: "text", icon: "markdown", name: "Markdown Preview", short: "Markdown",
    desc: "Write README files and notes with a live preview of headings, tables, task lists and code blocks.",
    keywords: "markdown md preview readme render html github",
    explain: "<p>Markdown is the plain text format behind README files, GitHub comments, docs sites and many note apps. <code>**bold**</code> becomes <b>bold</b> and <code># Title</code> becomes a heading.</p><p>Write on the left and check the result on the right before you commit. Switch to HTML to copy the rendered markup into an email or a CMS.</p>",
    example: { input: SAMPLE },
    detect(s) { const l = s.split("\n"); return l.length > 2 && l.some((x) => /^#{1,3}\s/.test(x)) && l.some((x) => /^\s*[-*]\s|\*\*|```|\[.+\]\(.+\)/.test(x)) ? { score: 60, why: "Looks like Markdown", sub: "See the rendered preview" } : null; },
    transform: {
      input: { label: "Markdown", placeholder: "# Write some Markdown", drop: "text" },
      outputLabel: "Preview",
      options: [{ id: "view", type: "seg", label: "Show", choices: [["preview", "Preview"], ["html", "HTML"]], value: "preview" }],
      run(src, o) {
        const html = DP.markdown(src);
        const words = (src.match(/[\p{L}\p{N}]+/gu) || []).length;
        return o.view === "html" ? { out: html.replace(/></g, ">\n<"), copy: html, meta: words + " words" } : { html: `<article class="md">${html}</article>`, copy: html, meta: words + " words" };
      }
    }
  });
})();
