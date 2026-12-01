/* Unix timestamp converter with a live clock and common time zones */
(function () {
  const u = DP.u, $ = u.$;
  const ZONES = [["UTC", "UTC"], ["India", "Asia/Kolkata"], ["London", "Europe/London"], ["Berlin", "Europe/Berlin"], ["New York", "America/New_York"], ["San Francisco", "America/Los_Angeles"], ["Singapore", "Asia/Singapore"], ["Tokyo", "Asia/Tokyo"], ["Sydney", "Australia/Sydney"]];
  DP.register({
    id: "timestamp", cat: "time", icon: "timestamp", name: "Timestamp Converter", short: "Unix time",
    desc: "Convert Unix timestamps to readable dates and back. Seconds, milliseconds and microseconds are detected.",
    keywords: "timestamp unix epoch date time convert iso utc timezone ist milliseconds",
    explain: "<p>Computers often store time as a Unix timestamp: the number of seconds since 1 January 1970 in UTC, like <code>1761100000</code>. JavaScript and Java often use milliseconds, which gives 13 digits.</p><p>Paste a timestamp from a log or database to read it, or type a date like <code>2026-12-25 09:30</code> to get its timestamp.</p>",
    example: "1761100000",
    detect(s) { return /^-?\d{9,10}$/.test(s) || /^-?\d{12,13}$/.test(s) ? { score: 92, why: "Looks like a Unix timestamp", sub: s.replace("-", "").length >= 12 ? "13 digits, so milliseconds" : "10 digits, so seconds" } : /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s) ? { score: 80, why: "An ISO date", sub: "Get its timestamp and other zones" } : null; },
    mount(body, api) {
      body.innerHTML = `
        <div class="clock">
          <div class="clock-cell"><span class="lab">Now, Unix seconds</span><span class="big mono" data-s></span></div>
          <div class="clock-cell"><span class="lab">Milliseconds</span><span class="mid mono" data-ms></span></div>
          <div class="clock-cell"><span class="lab">Your time</span><span class="mid mono" data-local></span></div>
          <span class="grow"></span><span data-nowc></span>
        </div>
        <div class="pane"><div class="pane-head"><h2>Timestamp or date</h2><span class="grow"></span><span data-kind class="pills"></span><button class="btn sm" type="button" data-now>${DP.icon("timestamp")}Use now</button></div>
          <textarea class="code tiny" id="tsIn" spellcheck="false" placeholder="1761100000, 1761100000000, 2026-10-22T09:30:00Z or Dec 25 2026 09:30"></textarea><div data-msg></div></div>
        <div class="panes two">
          <div class="pane"><div class="pane-head"><h2>Formats</h2></div><div data-formats></div></div>
          <div class="pane"><div class="pane-head"><h2>Time zones</h2></div><div data-zones></div></div>
        </div>`;
      const inp = $("#tsIn", body);
      let primary = "";
      $("[data-nowc]", body).appendChild(u.copyBtn(() => String(Math.floor(Date.now() / 1000)), "Copy current timestamp"));
      const tick = () => { const n = Date.now(); $("[data-s]", body).textContent = Math.floor(n / 1000); $("[data-ms]", body).textContent = n; $("[data-local]", body).textContent = new Date(n).toLocaleTimeString(); };
      tick(); const timer = setInterval(tick, 1000); api.onLeave(() => clearInterval(timer));
      function run() {
        const s = inp.value.trim(), msg = $("[data-msg]", body), kind = $("[data-kind]", body);
        msg.innerHTML = ""; kind.innerHTML = "";
        const F = $("[data-formats]", body), Z = $("[data-zones]", body);
        if (!s) { F.innerHTML = '<div class="empty">Results show up here.</div>'; Z.innerHTML = ""; primary = ""; return; }
        let ms;
        if (/^-?\d+(\.\d+)?$/.test(s)) {
          const n = Number(s), digits = s.replace(/^-/, "").split(".")[0].length;
          if (digits >= 16) { ms = n / 1000; kind.innerHTML = '<span class="pill neutral">microseconds</span>'; }
          else if (digits >= 12) { ms = n; kind.innerHTML = '<span class="pill neutral">milliseconds</span>'; }
          else { ms = n * 1000; kind.innerHTML = '<span class="pill neutral">seconds</span>'; }
        } else {
          ms = Date.parse(s.replace(/^(\d{4}-\d{2}-\d{2}) (\d)/, "$1T$2"));
          if (isNaN(ms)) ms = Date.parse(s);
          kind.innerHTML = '<span class="pill neutral">date text</span>';
        }
        if (isNaN(ms) || !isFinite(ms) || Math.abs(ms) > 8.64e15) { F.innerHTML = ""; Z.innerHTML = ""; primary = ""; msg.innerHTML = DP.ui.msg({ t: "bad", html: "<b>That is not a date I can read.</b> Try a number like 1761100000, or a date like 2026-12-25 09:30." }); return; }
        const d = new Date(ms); primary = String(Math.floor(ms / 1000));
        const start = Date.UTC(d.getUTCFullYear(), 0, 1), doy = Math.floor((ms - start) / 864e5) + 1;
        const wk = (() => { const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y0) / 864e5 + 1) / 7); })();
        F.innerHTML = ""; F.appendChild(DP.ui.rows([
          { k: "Unix seconds", v: primary }, { k: "Milliseconds", v: String(Math.round(ms)) }, { k: "ISO 8601, UTC", v: d.toISOString() },
          { k: "Your local time", v: d.toLocaleString(undefined, { dateStyle: "full", timeStyle: "long" }) }, { k: "HTTP date", v: d.toUTCString() },
          { k: "Relative", v: u.relTime(ms), copy: false }, { k: "Calendar", v: `Day ${doy} · ISO week ${wk} · ${d.toLocaleDateString("en", { weekday: "long", timeZone: "UTC" })} in UTC`, copy: false }
        ]));
        Z.innerHTML = ""; Z.appendChild(DP.ui.rows(ZONES.map(([n, tz]) => { try { return { k: n, v: d.toLocaleString("en-GB", { timeZone: tz, weekday: "short", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZoneName: "short" }) }; } catch (e) { return { k: n, v: "Not supported", copy: false }; } })));
      }
      $("[data-now]", body).addEventListener("click", () => { inp.value = String(Math.floor(Date.now() / 1000)); run(); api.remember(inp.value); });
      inp.addEventListener("input", () => { run(); api.remember(inp.value); });
      return { run, copy: () => primary, get: () => inp.value, set: (v) => { inp.value = v == null ? "" : String(v); run(); }, focus: () => inp.focus(), clear: () => { inp.value = ""; run(); } };
    }
  });
})();
