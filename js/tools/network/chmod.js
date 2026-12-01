/* chmod calculator: tick boxes, numbers and symbols in sync */
(function () {
  const u = DP.u, $ = u.$;
  const WHO = [["owner", "Owner", "u"], ["group", "Group", "g"], ["others", "Others", "o"]];
  const PERM = [["r", "Read", 4], ["w", "Write", 2], ["x", "Run", 1]];
  const PRESETS = [["644", "Normal files"], ["755", "Scripts and folders"], ["600", "Private keys, .env"], ["700", "Private folders"], ["775", "Shared team folder"], ["400", "Read only secrets"], ["777", "Everyone, everything"]];
  const COMMON = ["644", "755", "600", "700", "775", "664", "640", "750", "400", "444", "777", "666"];
  DP.register({
    id: "chmod", cat: "network", icon: "chmod", name: "chmod Calculator", short: "file permissions",
    desc: "Turn Linux file permissions between ticks, numbers like 755 and symbols like rwxr-xr-x, explained in words.",
    keywords: "chmod permissions linux unix file rwx 755 644 octal umask",
    explain: "<p>Linux gives every file three sets of permissions: for the owner, the group and everyone else. Each set can read (4), write (2) and run (1). Adding them gives one digit, so <code>755</code> means the owner can do everything, and others can read and run.</p><p>SSH will refuse a private key unless it is <code>600</code>. Web files are usually <code>644</code>, and scripts and folders <code>755</code>. Avoid <code>777</code> on servers.</p>",
    example: "755",
    detect(s) { return /^[0-7]{3,4}$/.test(s) && COMMON.includes(s.slice(-3)) ? { score: 84, why: "A permission number", sub: "See what " + s + " allows" } : /^[-dl]?([r-][w-][xsS-]){2}[r-][w-][xtT-]$/.test(s) ? { score: 88, why: "Permission symbols", sub: "Get the number for chmod" } : null; },
    mount(body, api) {
      body.innerHTML = `
        <div class="chips">${PRESETS.map(([n, l]) => `<button type="button" class="chip-btn" data-n="${n}"><b class="mono">${n}</b>${l}</button>`).join("")}</div>
        <div class="panes two">
          <div class="pane"><div class="pane-head"><h2>Permissions</h2></div>
            <div class="perm-grid"><span></span>${PERM.map(([, l]) => `<span class="ph-h">${l}</span>`).join("")}
              ${WHO.map(([w, l]) => `<span class="pw-h">${l}</span>${PERM.map(([p]) => `<label class="perm" for="pm-${w}-${p}"><input type="checkbox" id="pm-${w}-${p}" data-w="${w}" data-p="${p}"><span>${p}</span></label>`).join("")}`).join("")}
            </div>
            <div class="toolbar pad"><label class="check"><input type="checkbox" id="pmSuid"> setuid</label><label class="check"><input type="checkbox" id="pmSgid"> setgid</label><label class="check"><input type="checkbox" id="pmSticky"> sticky</label></div>
            <div class="form-grid pad"><label for="pmNum">Number<input class="input mono lg" id="pmNum" inputmode="numeric" autocomplete="off"></label><label for="pmSym">Symbols<input class="input mono lg" id="pmSym" autocomplete="off" spellcheck="false"></label></div>
          </div>
          <div class="pane"><div class="pane-head"><h2>Result</h2><span data-warn class="pills"></span></div><div data-rows></div></div>
        </div>`;
      let num = "";
      const box = (w, p) => $(`#pm-${w}-${p}`, body);
      function digits() { return WHO.map(([w]) => PERM.reduce((s, [p, , v]) => s + (box(w, p).checked ? v : 0), 0)); }
      function special() { return ($("#pmSuid", body).checked ? 4 : 0) + ($("#pmSgid", body).checked ? 2 : 0) + ($("#pmSticky", body).checked ? 1 : 0); }
      function symbols(d, sp) {
        return d.map((v, i) => { let s = (v & 4 ? "r" : "-") + (v & 2 ? "w" : "-"); const x = v & 1, bit = [4, 2, 1][i] & sp; s += bit ? (i === 2 ? (x ? "t" : "T") : (x ? "s" : "S")) : x ? "x" : "-"; return s; }).join("");
      }
      function render(from) {
        const d = digits(), sp = special();
        num = (sp ? String(sp) : "") + d.join("");
        const sym = symbols(d, sp);
        if (from !== "num") $("#pmNum", body).value = num;
        if (from !== "sym") $("#pmSym", body).value = sym;
        const words = (v) => { const a = []; if (v & 4) a.push("read"); if (v & 2) a.push("write"); if (v & 1) a.push("run"); return a.length ? a.join(", ") : "nothing"; };
        const rows = $("[data-rows]", body); rows.innerHTML = "";
        rows.appendChild(DP.ui.rows([
          { k: "Number", v: num }, { k: "Symbols", v: sym }, { k: "ls -l shows", v: "-" + sym, sub: "A d at the start instead of - means a folder" },
          { k: "Command", v: `chmod ${num} file` }, { k: "Symbolic command", v: `chmod u=${sym.slice(0, 3).replace(/-/g, "")},g=${sym.slice(3, 6).replace(/-/g, "")},o=${sym.slice(6).replace(/-/g, "")} file`.replace(/[sStT]/g, (c) => (c.toLowerCase() === "t" ? "t" : "s")) },
          { k: "Owner can", v: words(d[0]), copy: false }, { k: "Group can", v: words(d[1]), copy: false }, { k: "Others can", v: words(d[2]), copy: false }
        ]));
        const warn = $("[data-warn]", body);
        warn.innerHTML = d[2] & 2 ? `<span class="pill bad">Anyone can write</span>` : d[0] === 6 && d[1] === 0 && d[2] === 0 ? `<span class="pill ok">Good for SSH keys</span>` : "";
      }
      function setNum(v) {
        const s = String(v).trim(); if (!/^[0-7]{3,4}$/.test(s)) return false;
        const four = s.padStart(4, "0"), sp = +four[0];
        WHO.forEach(([w], i) => PERM.forEach(([p, , val]) => (box(w, p).checked = !!(+four[i + 1] & val))));
        $("#pmSuid", body).checked = !!(sp & 4); $("#pmSgid", body).checked = !!(sp & 2); $("#pmSticky", body).checked = !!(sp & 1);
        return true;
      }
      function setSym(v) {
        const s = String(v).trim().replace(/^[-dl]/, ""); if (!/^([r-][w-][xsS-]){2}[r-][w-][xtT-]$/.test(s)) return false;
        WHO.forEach(([w], i) => { const part = s.slice(i * 3, i * 3 + 3); box(w, "r").checked = part[0] === "r"; box(w, "w").checked = part[1] === "w"; box(w, "x").checked = /[xst]/.test(part[2]); });
        $("#pmSuid", body).checked = /[sS]/.test(s[2]); $("#pmSgid", body).checked = /[sS]/.test(s[5]); $("#pmSticky", body).checked = /[tT]/.test(s[8]);
        return true;
      }
      u.$$("input[type=checkbox]", body).forEach((c) => c.addEventListener("change", () => { render(); api.remember(num); }));
      $("#pmNum", body).addEventListener("input", (e) => { if (setNum(e.target.value)) { render("num"); api.remember(num); } });
      $("#pmSym", body).addEventListener("input", (e) => { if (setSym(e.target.value)) { render("sym"); api.remember(num); } });
      u.$$("[data-n]", body).forEach((b) => b.addEventListener("click", () => { setNum(b.dataset.n); render(); api.remember(num); }));
      const set = (v) => { if (!setNum(v || "755")) setSym(v); render(); };
      return { run: () => render(), copy: () => num, get: () => num, set, focus: () => $("#pmNum", body).focus(), clear: () => set("644") };
    }
  });
})();
