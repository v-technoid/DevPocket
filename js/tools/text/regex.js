/* Regex tester: live highlights, capture groups, replace, presets and a plain word explanation */
(function () {
  const u = DP.u, $ = u.$;
  const PRESETS = [
    ["Email address", "[\\w.+-]+@[\\w-]+\\.[\\w.-]+", "gi"], ["Indian mobile", "(?:\\+91[\\s-]?)?[6-9]\\d{4}[\\s-]?\\d{5}", "g"], ["Indian PIN code", "\\b[1-9]\\d{5}\\b", "g"],
    ["PAN card", "\\b[A-Z]{5}\\d{4}[A-Z]\\b", "g"], ["GSTIN", "\\b\\d{2}[A-Z]{5}\\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\\b", "g"], ["IFSC code", "\\b[A-Z]{4}0[A-Z0-9]{6}\\b", "g"],
    ["URL", "https?:\\/\\/[^\\s/$.?#].[^\\s]*", "gi"], ["IPv4 address", "\\b(?:(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\b", "g"], ["Date YYYY-MM-DD", "\\b(\\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])\\b", "g"],
    ["Hex colour", "#(?:[0-9a-fA-F]{3}){1,2}\\b", "g"], ["UUID", "\\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\b", "gi"], ["Strong password", "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^\\w\\s]).{12,}$", "gm"]
  ];
  const EX = { pattern: "(?<user>[\\w.+]+)@(?<domain>[\\w-]+\\.[\\w.]+)", flags: "gi", text: "Reach the team at priya.raman@acme.dev or support@acme.co.in.\nOld address, no longer used: arjun@legacy-mail.com\nNot an email: hello@ or @example.com", replace: "$<user> at $<domain>" };
  const ESC = { d: "a digit 0 to 9", D: "anything except a digit", w: "a letter, digit or underscore", W: "anything except a letter, digit or underscore", s: "a space, tab or new line", S: "anything except whitespace", b: "a word boundary", B: "not a word boundary", n: "a new line", t: "a tab", r: "a carriage return" };
  function explainRx(p, flags) {
    const out = []; let i = 0, group = 0, lit = "";
    const flush = () => { if (lit) { out.push([lit, `the text “${lit}”`]); lit = ""; } };
    const takeLast = () => { if (lit) { const last = lit.slice(-1); lit = lit.slice(0, -1); flush(); out.push([last, `the character “${last}”`]); } };
    while (i < p.length) {
      const c = p[i];
      if (c === "\\") { const n = p[i + 1] || ""; if (ESC[n]) { flush(); out.push(["\\" + n, ESC[n]]); } else if (/[1-9]/.test(n)) { flush(); out.push(["\\" + n, "the same text as group " + n]); } else lit += n; i += 2; continue; }
      if (c === "[") { flush(); let j = i + 1; if (p[j] === "^") j++; if (p[j] === "]") j++; while (j < p.length && p[j] !== "]") { if (p[j] === "\\") j++; j++; } const cls = p.slice(i, j + 1), neg = cls[1] === "^"; out.push([cls, (neg ? "one character not in " : "one character from ") + cls.slice(neg ? 2 : 1, -1)]); i = j + 1; continue; }
      if (c === "(") {
        flush();
        const look = [["(?:", "start a group that is not captured"], ["(?=", "followed by"], ["(?!", "not followed by"], ["(?<=", "preceded by"], ["(?<!", "not preceded by"]].find(([s]) => p.startsWith(s, i));
        if (look) { out.push(look); i += look[0].length; continue; }
        const nm = /^\(\?<([A-Za-z_]\w*)>/.exec(p.slice(i));
        if (nm) { group++; out.push([nm[0], `start group ${group}, named “${nm[1]}”`]); i += nm[0].length; continue; }
        group++; out.push(["(", "start capture group " + group]); i++; continue;
      }
      if (c === ")") { flush(); out.push([")", "end of group"]); i++; continue; }
      if ("+*?".includes(c)) { takeLast(); const lazy = p[i + 1] === "?"; const m = { "+": "one or more of the previous", "*": "zero or more of the previous", "?": "the previous is optional" }[c]; out.push([c + (lazy ? "?" : ""), m + (lazy ? ", as few as possible" : "")]); i += lazy ? 2 : 1; continue; }
      if (c === "{") { const m = /^\{(\d+)(,(\d*))?\}\??/.exec(p.slice(i)); if (m) { takeLast(); out.push([m[0], !m[2] ? `exactly ${m[1]} of the previous` : m[3] === "" ? `${m[1]} or more of the previous` : `between ${m[1]} and ${m[3]} of the previous`]); i += m[0].length; continue; } }
      if (c === "^") { flush(); out.push(["^", flags.includes("m") ? "start of a line" : "start of the text"]); i++; continue; }
      if (c === "$") { flush(); out.push(["$", flags.includes("m") ? "end of a line" : "end of the text"]); i++; continue; }
      if (c === ".") { flush(); out.push([".", flags.includes("s") ? "any character" : "any character except a new line"]); i++; continue; }
      if (c === "|") { flush(); out.push(["|", "or"]); i++; continue; }
      lit += c; i++;
    }
    flush(); return out;
  }
  DP.register({
    id: "regex", cat: "text", icon: "regex", name: "Regex Tester", short: "a regular expression",
    desc: "Test a pattern with live highlights, capture groups and replace, plus a plain word explanation of each part.",
    keywords: "regex regexp regular expression test match replace pattern validate",
    explain: "<p>A regular expression is a small pattern language for finding text. <code>\\b[1-9]\\d{5}\\b</code> finds a six digit Indian PIN code. Regex powers form validation, log searching and find and replace in editors.</p><p>Type a pattern and some text. Matches light up, every part of the pattern is explained in words, and presets cover common Indian formats like PAN, GSTIN and IFSC. This uses the JavaScript flavour of regex.</p>",
    example: JSON.stringify(EX),
    detect(s) { return /[\\^$|?*+()[\]{}]/.test(s) && /\\[dwsb]|\[[^\]]+\]|\(\?/.test(s) && !/\s{2,}/.test(s) && s.length < 200 && !s.includes("\n") ? { score: 72, why: "Looks like a regex", sub: "Test it against sample text", value: JSON.stringify({ pattern: s.replace(/^\/(.*)\/([gimsuy]*)$/, "$1"), flags: (/\/([gimsuy]*)$/.exec(s) || [, "g"])[1] || "g", text: "", replace: "" }) } : null; },
    mount(body, api) {
      body.innerHTML = `
        <div class="pane"><div class="rx-line mono"><span class="slash">/</span><input id="rxPat" spellcheck="false" autocomplete="off" placeholder="Pattern, like \\d{3}-\\d{4}" aria-label="Pattern"><span class="slash">/</span>
          <div class="rx-flags" role="group" aria-label="Flags">${[["g", "Global: every match"], ["i", "Ignore case"], ["m", "Multiline: ^ and $ match each line"], ["s", "Dot matches new lines"], ["u", "Unicode"]].map(([f, t]) => `<button type="button" data-f="${f}" title="${t}" aria-pressed="false">${f}</button>`).join("")}</div>
          <label class="rx-preset" for="rxPreset"><select id="rxPreset" aria-label="Presets"><option value="">Presets</option>${PRESETS.map((p, i) => `<option value="${i}">${p[0]}</option>`).join("")}</select></label></div>
          <div class="explain-chips" data-explain></div><div data-msg></div></div>
        <div class="panes two">
          <div class="pane"><div class="pane-head"><h2>Test text</h2><span class="grow"></span><span data-count class="pills"></span></div><textarea class="code mid" id="rxText" spellcheck="false" placeholder="Paste text to search in"></textarea></div>
          <div class="pane"><div class="pane-head"><h2>Matches highlighted</h2></div><pre class="code-out hl mid" data-hl tabindex="0"></pre></div>
        </div>
        <div class="panes two">
          <div class="pane"><div class="pane-head"><h2>Match list</h2></div><div class="table-wrap" data-list></div></div>
          <div class="pane"><div class="pane-head"><h2>Replace with</h2><span class="grow"></span><span data-rcopy></span></div>
            <input id="rxRep" class="rx-rep mono" spellcheck="false" placeholder="Replacement. Use $1 or $<name> for groups" aria-label="Replacement">
            <pre class="code-out short" data-rout tabindex="0"></pre></div>
        </div>`;
      const pat = $("#rxPat", body), txt = $("#rxText", body), rep = $("#rxRep", body);
      const flags = new Set(["g"]);
      let replaced = "";
      $("[data-rcopy]", body).appendChild(u.copyBtn(() => replaced, "Copy replaced text"));
      const syncFlags = () => u.$$(".rx-flags button", body).forEach((b) => b.setAttribute("aria-pressed", flags.has(b.dataset.f)));
      function run() {
        const p = pat.value, t = txt.value, f = Array.from(flags).join("");
        const msg = $("[data-msg]", body), hl = $("[data-hl]", body), list = $("[data-list]", body);
        msg.innerHTML = "";
        $("[data-explain]", body).innerHTML = p ? explainRx(p, f).map(([tok, m]) => `<span class="chip"><code>${u.esc(tok)}</code>${u.esc(m)}</span>`).join("") : '<span class="chip">Type a pattern above and each part is explained here.</span>';
        if (!p) { hl.textContent = t; list.innerHTML = '<div class="empty">No pattern yet.</div>'; $("[data-rout]", body).textContent = t; replaced = t; $("[data-count]", body).innerHTML = ""; return; }
        let rx;
        try { rx = new RegExp(p, f.includes("g") ? f : f + "g"); }
        catch (e) { msg.innerHTML = DP.ui.msg({ t: "bad", html: `<b>The pattern has an error.</b> ${u.esc(e.message.replace(/^Invalid regular expression: /, ""))}` }); hl.textContent = t; list.innerHTML = ""; return; }
        const matches = []; let m, guard = 0;
        while ((m = rx.exec(t)) && guard++ < 5000) { matches.push(m); if (m[0] === "") rx.lastIndex++; if (!f.includes("g")) break; }
        $("[data-count]", body).innerHTML = matches.length ? `<span class="pill ok">${matches.length} match${matches.length === 1 ? "" : "es"}</span>` : `<span class="pill neutral">no matches</span>`;
        let html = "", pos = 0;
        matches.forEach((mm, k) => { if (mm[0] === "") return; html += u.esc(t.slice(pos, mm.index)) + `<mark class="${k % 2 ? "alt" : ""}">${u.esc(mm[0])}</mark>`; pos = mm.index + mm[0].length; });
        hl.innerHTML = html + u.esc(t.slice(pos)) || '<span class="ph">Add some test text.</span>';
        const g = matches[0] ? matches[0].length - 1 : 0, names = matches[0] && matches[0].groups ? Object.keys(matches[0].groups) : [];
        list.innerHTML = matches.length ? `<table class="t"><thead><tr><th>#</th><th>Match</th><th>At</th>${Array.from({ length: g }, (_, i) => `<th>${u.esc(names[i] || "Group " + (i + 1))}</th>`).join("")}</tr></thead><tbody>${matches.slice(0, 300).map((mm, k) => `<tr><td class="n">${k + 1}</td><td>${u.esc(mm[0]) || '<span class="ph">empty</span>'}</td><td class="n">${mm.index}</td>${Array.from({ length: g }, (_, i) => `<td>${mm[i + 1] == null ? '<span class="ph">none</span>' : u.esc(mm[i + 1])}</td>`).join("")}</tr>`).join("")}</tbody></table>` : '<div class="empty">Nothing matched. Check the flags, especially i for ignore case.</div>';
        try { replaced = rep.value ? t.replace(new RegExp(p, f), rep.value) : t; } catch (e) { replaced = t; }
        $("[data-rout]", body).textContent = replaced;
      }
      const state = () => JSON.stringify({ pattern: pat.value, flags: Array.from(flags).join(""), text: txt.value, replace: rep.value });
      const save = () => api.remember(state());
      u.$$(".rx-flags button", body).forEach((b) => b.addEventListener("click", () => { flags.has(b.dataset.f) ? flags.delete(b.dataset.f) : flags.add(b.dataset.f); syncFlags(); run(); save(); }));
      $("#rxPreset", body).addEventListener("change", (e) => { const p = PRESETS[+e.target.value]; if (!p) return; pat.value = p[1]; flags.clear(); p[2].split("").forEach((x) => flags.add(x)); syncFlags(); e.target.value = ""; run(); save(); u.toast(p[0] + " pattern loaded"); });
      [pat, txt, rep].forEach((x) => x.addEventListener("input", () => { run(); save(); }));
      function set(v) {
        let o = v;
        if (typeof v === "string") { try { const j = JSON.parse(v); if (j && typeof j === "object" && "pattern" in j) o = j; } catch (e) {} }
        if (typeof o === "string") txt.value = o;
        else if (o) { pat.value = o.pattern || ""; txt.value = o.text || ""; rep.value = o.replace || ""; flags.clear(); (o.flags || "g").split("").forEach((x) => flags.add(x)); syncFlags(); }
        run();
      }
      syncFlags();
      return { run, set, copy: () => replaced, get: state, blank: JSON.stringify({ pattern: "", flags: "g", text: "", replace: "" }), focus: () => pat.focus(), clear: () => set({ pattern: "", flags: "g", text: "", replace: "" }), label: (v) => { try { const j = JSON.parse(v); return "/" + j.pattern + "/" + j.flags; } catch (e) { return v; } } };
    }
  });
})();
