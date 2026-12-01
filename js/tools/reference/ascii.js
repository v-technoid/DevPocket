/* ASCII table: decimal, hex, octal, binary and names for codes 0 to 127 */
(function () {
  const u = DP.u, $ = u.$;
  const CTRL = ["NUL Null", "SOH Start of heading", "STX Start of text", "ETX End of text, Ctrl+C", "EOT End of transmission, Ctrl+D", "ENQ Enquiry", "ACK Acknowledge", "BEL Bell \\a", "BS Backspace \\b", "HT Tab \\t", "LF Line feed, new line \\n", "VT Vertical tab \\v", "FF Form feed \\f", "CR Carriage return \\r", "SO Shift out", "SI Shift in", "DLE Data link escape", "DC1 XON, Ctrl+Q", "DC2 Device control 2", "DC3 XOFF, Ctrl+S", "DC4 Device control 4", "NAK Negative acknowledge", "SYN Synchronous idle", "ETB End of block", "CAN Cancel", "EM End of medium", "SUB Substitute, Ctrl+Z", "ESC Escape \\x1b", "FS File separator", "GS Group separator", "RS Record separator", "US Unit separator"];
  DP.register({
    id: "ascii", cat: "reference", icon: "ascii", name: "ASCII Table", short: "ASCII",
    desc: "All 128 ASCII codes with decimal, hex, octal, binary and the names of control characters.",
    keywords: "ascii table character codes decimal hex octal binary control characters escape",
    explain: "<p>ASCII gives a number to every English letter, digit, symbol and control code. It is the first 128 characters of UTF-8, so it still matters everywhere: escape sequences, terminal colours, serial protocols and parsers.</p><p>Search by character, number or name like <b>tab</b> or <b>escape</b>. Click any row to copy the character's hex code.</p>",
    example: "",
    mount(body, api) {
      body.innerHTML = `<div class="toolbar"><label class="mini-search wide" for="asQ">${DP.icon("search")}<input id="asQ" type="search" placeholder="Search A, 65, 0x41, tab, escape…" autocomplete="off"></label><div class="seg" role="group" aria-label="Show" data-f><button type="button" data-v="" aria-pressed="true">All</button><button type="button" data-v="c">Control</button><button type="button" data-v="p">Printable</button></div></div><div class="pane"><div class="table-wrap"><table class="t ascii-t"><thead><tr><th>Char</th><th>Dec</th><th>Hex</th><th>Oct</th><th>Binary</th><th>Name</th></tr></thead><tbody data-rows></tbody></table></div></div>`;
      const q = $("#asQ", body); let f = "", first = "";
      function run() {
        const s = q.value.trim().toLowerCase(); first = "";
        const rows = [];
        for (let i = 0; i < 128; i++) {
          const ch = i < 32 ? CTRL[i].split(" ")[0] : i === 127 ? "DEL" : i === 32 ? "Space" : String.fromCharCode(i);
          const name = i < 32 ? CTRL[i].slice(CTRL[i].indexOf(" ") + 1) : i === 127 ? "Delete" : i === 32 ? "Space" : /[a-z]/i.test(ch) ? (ch === ch.toUpperCase() ? "Capital " : "Small ") + ch.toUpperCase() : /\d/.test(ch) ? "Digit " + ch : "";
          const ctrl = i < 32 || i === 127;
          if (f === "c" && !ctrl) continue; if (f === "p" && ctrl) continue;
          const hex = i.toString(16).toUpperCase().padStart(2, "0");
          if (s && !(String(i) === s || "0x" + hex.toLowerCase() === s || hex.toLowerCase() === s || (s.length === 1 && String.fromCharCode(i) === q.value.trim()) || (s.length > 1 && (ch + " " + name).toLowerCase().includes(s)))) continue;
          if (!first) first = "0x" + hex;
          rows.push(`<tr data-hex="0x${hex}" class="${ctrl ? "ctrl-row" : ""}"><td class="glyph-cell"><b>${u.esc(ch)}</b></td><td class="n">${i}</td><td>0x${hex}</td><td>${i.toString(8).padStart(3, "0")}</td><td>${i.toString(2).padStart(8, "0")}</td><td class="wrap">${u.esc(name)}</td></tr>`);
        }
        $("[data-rows]", body).innerHTML = rows.join("") || '<tr><td colspan="6" class="wrap">No match.</td></tr>';
        u.$$("[data-hex]", body).forEach((r) => r.addEventListener("click", () => u.copy(r.dataset.hex)));
      }
      q.addEventListener("input", () => { run(); if (q.value.length > 1) api.remember(q.value); });
      u.$$("[data-f] button", body).forEach((b) => b.addEventListener("click", () => { f = b.dataset.v; u.$$("[data-f] button", body).forEach((x) => x.setAttribute("aria-pressed", x === b)); run(); }));
      return { run, copy: () => first, get: () => q.value, set: (v) => { q.value = v ? String(v) : ""; run(); }, focus: () => q.focus(), clear: () => { q.value = ""; run(); } };
    }
  });
})();
