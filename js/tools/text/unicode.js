/* Unicode inspector: reveal hidden and look alike characters, and clean them out */
(function () {
  const u = DP.u;
  const SPECIAL = {
    0x200B: ["ZERO WIDTH SPACE", "Invisible. Breaks string matching and search."], 0x200C: ["ZERO WIDTH NON-JOINER", "Invisible."], 0x200D: ["ZERO WIDTH JOINER", "Invisible. Normal inside emoji sequences."],
    0x2060: ["WORD JOINER", "Invisible."], 0xFEFF: ["BYTE ORDER MARK", "Invisible. Often at the start of files saved in Windows tools."], 0x00A0: ["NO-BREAK SPACE", "Looks like a space but is not one. Common in text copied from web pages and Word."],
    0x202F: ["NARROW NO-BREAK SPACE", "Looks like a space."], 0x2007: ["FIGURE SPACE", "Looks like a space."], 0x3000: ["IDEOGRAPHIC SPACE", "Wide space."], 0x00AD: ["SOFT HYPHEN", "Usually invisible."],
    0x200E: ["LEFT-TO-RIGHT MARK", "Invisible direction control."], 0x200F: ["RIGHT-TO-LEFT MARK", "Invisible direction control."], 0x202A: ["LEFT-TO-RIGHT EMBEDDING", "Direction control."], 0x202B: ["RIGHT-TO-LEFT EMBEDDING", "Direction control."],
    0x202C: ["POP DIRECTIONAL FORMATTING", "Direction control."], 0x202D: ["LEFT-TO-RIGHT OVERRIDE", "Can hide malicious code (Trojan Source)."], 0x202E: ["RIGHT-TO-LEFT OVERRIDE", "Can reverse how text looks. Used to fake file names."],
    0x2066: ["LEFT-TO-RIGHT ISOLATE", "Direction control."], 0x2067: ["RIGHT-TO-LEFT ISOLATE", "Direction control."], 0x2068: ["FIRST STRONG ISOLATE", "Direction control."], 0x2069: ["POP DIRECTIONAL ISOLATE", "Direction control."],
    0x2018: ["LEFT SINGLE QUOTATION MARK", "Smart quote. Breaks code and shell commands."], 0x2019: ["RIGHT SINGLE QUOTATION MARK", "Smart quote. Breaks code and shell commands."], 0x201C: ["LEFT DOUBLE QUOTATION MARK", "Smart quote. Breaks JSON and code."], 0x201D: ["RIGHT DOUBLE QUOTATION MARK", "Smart quote. Breaks JSON and code."],
    0x2013: ["EN DASH", "Looks like a hyphen. Breaks command flags like –v."], 0x2014: ["EM DASH", "Looks like a hyphen."], 0x2212: ["MINUS SIGN", "Looks like a hyphen."], 0x2026: ["HORIZONTAL ELLIPSIS", "One character, not three dots."],
    0x0430: ["CYRILLIC SMALL A", "Looks exactly like Latin a. Used in fake domains."], 0x0435: ["CYRILLIC SMALL IE", "Looks like Latin e."], 0x043E: ["CYRILLIC SMALL O", "Looks like Latin o."], 0x0440: ["CYRILLIC SMALL ER", "Looks like Latin p."], 0x0441: ["CYRILLIC SMALL ES", "Looks like Latin c."], 0x0455: ["CYRILLIC SMALL DZE", "Looks like Latin s."], 0x0456: ["CYRILLIC SMALL I", "Looks like Latin i."], 0x0391: ["GREEK CAPITAL ALPHA", "Looks like Latin A."], 0x039F: ["GREEK CAPITAL OMICRON", "Looks like Latin O."]
  };
  const CLEAN = { 0x00A0: " ", 0x202F: " ", 0x2007: " ", 0x3000: " ", 0x2018: "'", 0x2019: "'", 0x201C: '"', 0x201D: '"', 0x2013: "-", 0x2014: "-", 0x2212: "-", 0x2026: "...", 0x0430: "a", 0x0435: "e", 0x043E: "o", 0x0440: "p", 0x0441: "c", 0x0455: "s", 0x0456: "i", 0x0391: "A", 0x039F: "O" };
  const cat = (ch) => /\p{L}/u.test(ch) ? "Letter" : /\p{N}/u.test(ch) ? "Number" : /\p{Zs}/u.test(ch) ? "Space" : /\p{P}/u.test(ch) ? "Punctuation" : /\p{S}/u.test(ch) ? "Symbol" : /\p{M}/u.test(ch) ? "Combining mark" : /\p{Cc}/u.test(ch) ? "Control" : /\p{Cf}/u.test(ch) ? "Format, invisible" : "Other";
  const script = (ch) => { for (const s of ["Latin", "Tamil", "Devanagari", "Telugu", "Kannada", "Malayalam", "Bengali", "Gujarati", "Gurmukhi", "Arabic", "Cyrillic", "Greek", "Han", "Hiragana", "Katakana", "Hangul", "Hebrew", "Thai"]) { try { if (new RegExp(`\\p{Script=${s}}`, "u").test(ch)) return s; } catch (e) {} } return /\p{Extended_Pictographic}/u.test(ch) ? "Emoji" : "Common"; };
  DP.register({
    id: "unicode", cat: "text", icon: "unicode", name: "Unicode Inspector", short: "hidden characters",
    desc: "Reveal invisible spaces, smart quotes and look alike letters that break code, then clean them out.",
    keywords: "unicode invisible zero width hidden characters smart quotes homoglyph nbsp bom inspect clean",
    explain: "<p>Text copied from Word, Slack, PDFs or web pages often carries characters you cannot see: zero width spaces, no-break spaces, smart quotes and dashes that look normal but break code, JSON and shell commands.</p><p>Paste text here to find them. Each one is named and explained, and the cleaned version swaps them for plain ASCII. It also catches Cyrillic letters that look like English ones, a common trick in phishing links.</p>",
    example: "curl –X POST “https://аpi.acme.dev/orders” -d ‘{“id”: 1}’​",
    detect(s) { return /[​-‏‪-‮⁠⁦-⁩﻿ ­]/.test(s) || (/[‘’“”]/.test(s) && /[{}()=;$]/.test(s)) ? { score: 82, why: "Has hidden or smart characters", sub: "Find and clean them" } : null; },
    transform: {
      input: { label: "Text", placeholder: "Paste text to inspect", drop: "text" },
      outputLabel: "Findings", slow: true,
      options: [{ id: "all", type: "check", label: "List every character", value: false }],
      run(src, o) {
        const chars = Array.from(src);
        const found = []; let cleaned = "";
        chars.forEach((ch, i) => { const cp = ch.codePointAt(0); if (SPECIAL[cp]) found.push([i, ch, cp]); cleaned += cp in CLEAN ? CLEAN[cp] : SPECIAL[cp] ? "" : ch; });
        const scripts = {}; chars.forEach((ch) => { if (/\p{L}/u.test(ch)) { const s = script(ch); scripts[s] = (scripts[s] || 0) + 1; } });
        const mixed = Object.keys(scripts).length > 1 && scripts.Latin && scripts.Cyrillic;
        const list = o.all ? chars.slice(0, 600).map((ch, i) => [i, ch, ch.codePointAt(0)]) : found;
        const show = (ch, cp) => (SPECIAL[cp] && /\p{Cf}|\p{Zs}/u.test(ch) ? `<span class="inv">${SPECIAL[cp][0].split(" ").map((w) => w[0]).join("")}</span>` : u.esc(ch === "\n" ? "↵" : ch === "\t" ? "⇥" : ch === " " ? "␠" : ch));
        const table = list.length ? `<div class="table-wrap"><table class="t"><thead><tr><th>At</th><th>Char</th><th>Code</th><th>Name or type</th><th>UTF-8</th><th>Why it matters</th></tr></thead><tbody>${list.map(([i, ch, cp]) => `<tr class="${SPECIAL[cp] ? "warn-row" : ""}"><td class="n">${i}</td><td class="glyph-cell">${show(ch, cp)}</td><td>U+${cp.toString(16).toUpperCase().padStart(4, "0")}</td><td>${u.esc(SPECIAL[cp] ? SPECIAL[cp][0] : cat(ch) + " · " + script(ch))}</td><td>${Array.from(u.enc.encode(ch)).map((b) => b.toString(16).toUpperCase().padStart(2, "0")).join(" ")}</td><td class="wrap">${u.esc(SPECIAL[cp] ? SPECIAL[cp][1] : "")}</td></tr>`).join("")}</tbody></table></div>` : "";
        const mark = chars.map((ch) => { const cp = ch.codePointAt(0); return SPECIAL[cp] ? `<mark title="${u.attr(SPECIAL[cp][0])}">${show(ch, cp)}</mark>` : u.esc(ch); }).join("");
        return {
          msg: found.length ? { t: "warn", html: `<b>Found ${found.length} hidden or look alike ${found.length === 1 ? "character" : "characters"}.</b> They are highlighted below, and Copy gives you the cleaned text.` } : { t: "ok", text: "No hidden or look alike characters found." },
          rows: [{ k: "Cleaned text", v: cleaned, sub: found.length ? "Hidden characters removed, quotes and dashes made plain" : "Same as the input" }, { k: "Characters", v: String(chars.length), sub: `${u.enc.encode(src).length} bytes in UTF-8 · scripts: ${Object.entries(scripts).map(([s, n]) => s + " " + n).join(", ") || "none"}`, copy: false }],
          html: (mixed ? DP.ui.msg({ t: "bad", html: "<b>Latin and Cyrillic letters are mixed.</b> This is how fake domains like аpple.com are made. Check every link." }) : "") + `<h3 class="sub-h">${DP.icon("unicode")}Your text, with hidden characters marked</h3><pre class="code-out hl inline-out">${mark}</pre>` + (table ? `<h3 class="sub-h">${DP.icon("yaml")}${o.all ? "Every character" : "Details"}</h3>` + table : ""),
          copy: cleaned
        };
      }
    }
  });
})();
