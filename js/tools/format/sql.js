/* SQL formatter: puts each clause on its own line and indents subqueries */
(function () {
  const u = DP.u;
  const SAMPLE = "select o.id, o.placed_at, c.name as customer, sum(i.qty * i.price) as total from orders o inner join customers c on c.id = o.customer_id left join order_items i on i.order_id = o.id where o.status in ('paid','shipped') and o.placed_at >= '2026-10-01' and c.city = 'Coimbatore' and o.id not in (select order_id from refunds where approved = true) group by o.id, o.placed_at, c.name having sum(i.qty * i.price) > 1000 order by total desc limit 20;";
  const CLAUSES = ["SELECT DISTINCT", "SELECT", "FROM", "WHERE", "GROUP BY", "ORDER BY", "HAVING", "LIMIT", "OFFSET", "UNION ALL", "UNION", "EXCEPT", "INTERSECT", "INSERT INTO", "VALUES", "UPDATE", "SET", "DELETE FROM", "RETURNING", "WITH", "WINDOW",
    "LEFT OUTER JOIN", "RIGHT OUTER JOIN", "FULL OUTER JOIN", "LEFT JOIN", "RIGHT JOIN", "INNER JOIN", "FULL JOIN", "CROSS JOIN", "JOIN", "ON CONFLICT"];
  const KEYWORDS = new Set(("ADD ALL ALTER AND ANY AS ASC BETWEEN BY CASE CAST CHECK COLUMN CONSTRAINT CREATE CROSS DATABASE DEFAULT DELETE DESC DISTINCT DO DROP ELSE END EXISTS FALSE FETCH FOREIGN FROM FULL GROUP HAVING IF ILIKE IN INDEX INNER INSERT INTERVAL INTO IS JOIN KEY LEFT LIKE LIMIT NOT NOTHING NULL OFFSET ON OR ORDER OUTER OVER PARTITION PRIMARY REFERENCES RETURNING RIGHT ROWS SELECT SET TABLE THEN TRUE UNION UNIQUE UPDATE USING VALUES VIEW WHEN WHERE WITH CONFLICT COUNT SUM AVG MIN MAX COALESCE NULLIF EXTRACT LOWER UPPER NOW").split(" "));

  function tokenize(s) {
    const re = /\s+|--[^\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'|"(?:""|[^"])*"|`[^`]*`|\d+(?:\.\d+)?|[A-Za-z_][\w$]*|::|<=|>=|<>|!=|\|\||[(),;.*=<>+\-/%]|./g;
    const out = []; let m;
    while ((m = re.exec(s))) { if (!/^\s+$/.test(m[0])) out.push(m[0]); }
    return out;
  }
  function format(sql, o) {
    const toks = tokenize(sql), ind = " ".repeat(o.indent);
    const kw = (w) => (o.kcase === "upper" ? w.toUpperCase() : o.kcase === "lower" ? w.toLowerCase() : w);
    let out = "", depth = 0, line = "";
    const stack = [];
    const lines = [];
    const flush = () => { if (line.trim()) lines.push(line.replace(/\s+$/, "")); line = ""; };
    const nl = (level) => { flush(); line = ind.repeat(Math.max(0, level)); };
    const clauseLevel = () => depth * 2;
    let prev = "";
    for (let i = 0; i < toks.length; i++) {
      let t = toks[i];
      const up = t.toUpperCase();
      let clause = null;
      if (/^[A-Za-z]/.test(t)) {
        for (const c of CLAUSES) {
          const parts = c.split(" ");
          if (parts.every((p, k) => (toks[i + k] || "").toUpperCase() === p)) { clause = c; i += parts.length - 1; break; }
        }
      }
      const inFunc = stack.length && stack[stack.length - 1] === "f";
      if (clause && !inFunc) {
        nl(clauseLevel()); line += kw(clause); nl(clauseLevel() + 1); prev = clause; continue;
      }
      if ((up === "AND" || up === "OR") && !inFunc && !/BETWEEN/i.test(prev)) { nl(clauseLevel() + 1); line += kw(up) + " "; prev = up; continue; }
      if (up === "ON" && !inFunc) { nl(clauseLevel() + 1); line += kw("ON") + " "; prev = up; continue; }
      if (t === "(") {
        const isSub = /^(SELECT|WITH)$/i.test(toks[i + 1] || "");
        const tight = line.trim() && ((/^[A-Za-z_][\w$]*$/.test(prev) && !KEYWORDS.has(prev.toUpperCase())) || /^(COUNT|SUM|AVG|MIN|MAX|COALESCE|NULLIF|EXTRACT|LOWER|UPPER|NOW|CAST)$/i.test(prev));
        if (tight) line = line.replace(/\s+$/, "");
        else if (line.trim() && !/\s$/.test(line)) line += " ";
        line += "(";
        stack.push(isSub ? "s" : "f");
        if (isSub) depth++;
        prev = "("; continue;
      }
      if (t === ")") {
        const top = stack.pop();
        if (top === "s") { depth--; nl(clauseLevel() + 1); line += ")"; }
        else line = line.replace(/\s+$/, "") + ")";
        prev = ")"; continue;
      }
      if (t === ",") { line = line.replace(/\s+$/, "") + ","; if (!inFunc) nl(clauseLevel() + 1); else line += " "; prev = ","; continue; }
      if (t === ";") { line = line.replace(/\s+$/, "") + ";"; flush(); lines.push(""); depth = 0; stack.length = 0; prev = ";"; continue; }
      if (t === "." || t === "::") { line = line.replace(/\s+$/, "") + t; prev = t; continue; }
      if (prev === "." || prev === "::" || prev === "(") line = line.replace(/\s+$/, "");
      else if (line.trim() && !/\s$/.test(line)) line += " ";
      if (/^[A-Za-z_]/.test(t) && KEYWORDS.has(up)) t = kw(t);
      line += t; prev = t;
    }
    flush();
    out = lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
    return out;
  }
  function minify(sql) { return tokenize(sql).filter((t) => !/^(--|\/\*)/.test(t)).join(" ").replace(/\s*([(),;.])\s*/g, (m, c) => (c === "(" ? "(" : c === ")" ? ")" : c === "," ? ", " : c === "." ? "." : "; ")).replace(/\(\s+/g, "(").trim(); }

  DP.register({
    id: "sql", cat: "format", icon: "sql", name: "SQL Formatter", short: "SQL formatting",
    desc: "Turn a long one line query into readable clauses, with joins, conditions and subqueries indented.",
    keywords: "sql format query beautify postgres mysql minify",
    explain: "<p>Queries copied from logs, ORMs or Slack often arrive on one line. Formatting puts <code>SELECT</code>, <code>FROM</code>, <code>WHERE</code> and each join on its own line, so you can see what the query actually does.</p><p>Works for most PostgreSQL, MySQL, SQLite and SQL Server queries. Strings and comments are left exactly as they were.</p>",
    example: { input: SAMPLE },
    detect(s) { return /^\s*(select|insert|update|delete|with|create|alter)\b[\s\S]*\b(from|into|set|table|values)\b/i.test(s) ? { score: 80, why: "Looks like an SQL query", sub: "Format it into readable clauses" } : null; },
    transform: {
      input: { label: "SQL", placeholder: "Paste a query", drop: "text" },
      outputLabel: "Formatted",
      options: [
        { id: "mode", type: "seg", label: "Output", choices: [["pretty", "Pretty"], ["min", "One line"]], value: "pretty" },
        { id: "kcase", type: "seg", label: "Keywords", choices: [["upper", "UPPER"], ["lower", "lower"], ["keep", "Keep"]], value: "upper" },
        { id: "indent", type: "select", label: "Indent", choices: [["2", "2 spaces"], ["4", "4 spaces"]], value: 2 }
      ],
      run(src, o) {
        const out = o.mode === "min" ? minify(src) : format(src, { kcase: o.kcase, indent: +o.indent });
        const n = (src.match(/;/g) || []).length || 1;
        return { out, meta: n + (n === 1 ? " statement" : " statements") };
      }
    }
  });
})();
