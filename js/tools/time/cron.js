/* Cron explainer: plain words and the next run times for a 5 field cron line */
(function () {
  const u = DP.u;
  const MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const DOW = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  const MONTH_N = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const DAY_N = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const MACROS = { "@yearly": "0 0 1 1 *", "@annually": "0 0 1 1 *", "@monthly": "0 0 1 * *", "@weekly": "0 0 * * 0", "@daily": "0 0 * * *", "@midnight": "0 0 * * *", "@hourly": "0 * * * *" };
  const FIELDS = [["Minute", 0, 59], ["Hour", 0, 23], ["Day of month", 1, 31], ["Month", 1, 12, MON], ["Day of week", 0, 7, DOW]];

  function parseField(s, [name, lo, hi, names]) {
    const set = new Set();
    s.split(",").forEach((part) => {
      let m = /^(\*|\?|[\w]+(?:-[\w]+)?)(?:\/(\d+))?$/.exec(part);
      if (!m) throw new Error(`“${part}” in the ${name.toLowerCase()} field is not valid`);
      const val = (x) => { if (names) { const i = names.indexOf(x.toUpperCase()); if (i >= 0) return i + (lo === 1 ? 1 : 0); } if (!/^\d+$/.test(x)) throw new Error(`“${x}” is not valid for ${name.toLowerCase()}`); const n = +x; if (n < lo || n > hi) throw new Error(`${name} must be between ${lo} and ${hi}, not ${n}`); return n; };
      let a, b; const step = m[2] ? +m[2] : 1;
      if (step < 1) throw new Error("A step after / must be 1 or more");
      if (m[1] === "*" || m[1] === "?") { a = lo; b = hi; }
      else if (m[1].includes("-")) { [a, b] = m[1].split("-").map(val); if (a > b) throw new Error(`${name} range ${a}-${b} goes backwards`); }
      else { a = val(m[1]); b = m[2] ? hi : a; }
      for (let i = a; i <= b; i += step) set.add(name === "Day of week" && i === 7 ? 0 : i);
    });
    return { set, star: s === "*" || s === "?", raw: s };
  }
  function parse(expr) {
    let e = expr.trim().replace(/\s+/g, " ");
    if (MACROS[e.toLowerCase()]) e = MACROS[e.toLowerCase()];
    const parts = e.split(" ");
    if (parts.length === 6) throw new Error("This has 6 fields. Quartz and some schedulers add seconds first. Remove the first field to read it as standard cron.");
    if (parts.length !== 5) throw new Error(`Cron needs 5 fields separated by spaces: minute, hour, day of month, month, day of week. This has ${parts.length}.`);
    return { expr: e, f: parts.map((p, i) => parseField(p, FIELDS[i])) };
  }
  const listWords = (arr) => (arr.length <= 1 ? arr.join("") : arr.slice(0, -1).join(", ") + " and " + arr[arr.length - 1]);
  const runs = (set, min, max) => { const a = Array.from(set).sort((x, y) => x - y); return a.length > 2 && a[a.length - 1] - a[0] === a.length - 1 ? [a[0], a[a.length - 1]] : null; };
  const t2 = (h, m) => u.pad(h) + ":" + u.pad(m);
  function describe({ f }) {
    const [mi, ho, dom, mon, dow] = f;
    const mins = Array.from(mi.set).sort((a, b) => a - b), hours = Array.from(ho.set).sort((a, b) => a - b);
    const stepOf = (raw) => { const m = /^\*\/(\d+)$/.exec(raw); return m ? +m[1] : null; };
    let time;
    if (mi.star && ho.star) time = "Every minute";
    else if (stepOf(mi.raw) && ho.star) time = `Every ${stepOf(mi.raw)} minutes`;
    else if (stepOf(mi.raw) && !ho.star) { const r = runs(ho.set); time = `Every ${stepOf(mi.raw)} minutes, ${r ? `from ${t2(r[0], 0)} to ${t2(r[1], 59)}` : "during hours " + listWords(hours.map(String))}`; }
    else if (mins.length === 1 && ho.star) time = mins[0] === 0 ? "At the start of every hour" : `At ${mins[0]} minutes past every hour`;
    else if (mins.length === 1 && stepOf(ho.raw)) time = `At ${mins[0]} minutes past every ${stepOf(ho.raw)} hours`;
    else if (mins.length * hours.length <= 6 && !ho.star) time = "At " + listWords(hours.flatMap((h) => mins.map((m) => t2(h, m))));
    else if (mins.length === 1) { const r = runs(ho.set); time = r ? `At ${mins[0]} minutes past every hour from ${t2(r[0], 0)} to ${t2(r[1], 0)}` : `At ${mins[0]} minutes past hours ${listWords(hours.map(String))}`; }
    else time = `At minutes ${listWords(mins.map(String))} past ${ho.star ? "every hour" : "hours " + listWords(hours.map(String))}`;
    let day = "";
    const days = Array.from(dow.set).sort((a, b) => a - b);
    const dowText = () => { const r = runs(dow.set); if (days.length === 5 && days.join() === "1,2,3,4,5") return "Monday to Friday"; if (days.join() === "0,6") return "on weekends"; return r ? `${DAY_N[r[0]]} to ${DAY_N[r[1]]}` : "on " + listWords(days.map((d) => DAY_N[d])); };
    const domText = () => { const d = Array.from(dom.set).sort((a, b) => a - b); const step = stepOf(dom.raw); return step ? `every ${step} days` : `on day ${listWords(d.map(String))} of the month`; };
    if (!dom.star && !dow.star) day = `, ${domText()}, and also ${dowText()}`;
    else if (!dom.star) day = ", " + domText();
    else if (!dow.star) day = ", " + dowText();
    let month = "";
    if (!mon.star) { const ms = Array.from(mon.set).sort((a, b) => a - b); const r = runs(mon.set); month = r ? `, ${MONTH_N[r[0] - 1]} to ${MONTH_N[r[1] - 1]}` : ", in " + listWords(ms.map((m) => MONTH_N[m - 1])); }
    return time + day + month;
  }
  function nextRuns(p, from, count) {
    const [mi, ho, dom, mon, dow] = p.f;
    const dayOk = (d) => { const a = dom.set.has(d.getDate()), b = dow.set.has(d.getDay()); return dom.star && dow.star ? true : dom.star ? b : dow.star ? a : a || b; };
    const out = []; const d = new Date(from); d.setSeconds(0, 0); d.setMinutes(d.getMinutes() + 1);
    let guard = 0;
    while (out.length < count && guard++ < 200000) {
      if (!mon.set.has(d.getMonth() + 1)) { d.setMonth(d.getMonth() + 1, 1); d.setHours(0, 0, 0, 0); continue; }
      if (!dayOk(d)) { d.setDate(d.getDate() + 1); d.setHours(0, 0, 0, 0); continue; }
      if (!ho.set.has(d.getHours())) { d.setHours(d.getHours() + 1, 0, 0, 0); continue; }
      if (!mi.set.has(d.getMinutes())) { d.setMinutes(d.getMinutes() + 1, 0, 0); continue; }
      out.push(new Date(d)); d.setMinutes(d.getMinutes() + 1, 0, 0);
    }
    return out;
  }
  DP.cron = { parse, describe, nextRuns };

  DP.register({
    id: "cron", cat: "time", icon: "cron", name: "Cron Explainer", short: "cron",
    desc: "Read a cron schedule in plain words and see exactly when it will run next, in your time zone.",
    keywords: "cron crontab schedule explain next run job kubernetes github actions",
    explain: "<p>Cron is the scheduling format used by Linux crontab, Kubernetes CronJobs, GitHub Actions and most job runners. Five fields mean minute, hour, day of month, month and day of week.</p><p><code>30 9 * * 1-5</code> means 09:30, Monday to Friday. Check a schedule here before you deploy it, so a nightly job does not run every minute by mistake. Times below use your computer's time zone. Many servers run cron in UTC.</p>",
    example: "30 9 * * 1-5",
    detect(s) { if (MACROS[s.toLowerCase()]) return { score: 90, why: "A cron macro", sub: "See when it runs" }; if (!/^([\d*?,\/\-A-Za-z]+\s+){4}[\d*?,\/\-A-Za-z]+$/.test(s)) return null; try { parse(s); return { score: 90, why: "A cron schedule", sub: "Read it in plain words" }; } catch (e) { return null; } },
    transform: {
      input: { label: "Cron expression", placeholder: "*/15 9-18 * * 1-5", size: "tiny" },
      layout: "stack", outputLabel: "Schedule",
      options: [{ id: "count", type: "select", label: "Show next", choices: [["5", "5 runs"], ["10", "10 runs"], ["25", "25 runs"]], value: "10" }],
      run(src, o) {
        let p;
        try { p = parse(src); } catch (e) { return { msg: { t: "bad", html: `<b>This is not a valid cron line.</b> ${u.esc(e.message)}.` } }; }
        const words = describe(p);
        const next = nextRuns(p, Date.now(), +o.count || 10);
        const fieldTable = `<h3 class="sub-h">${DP.icon("cron")}Field by field</h3><div class="cron-fields">${p.expr.split(" ").map((raw, i) => `<div class="cron-f"><code>${u.esc(raw)}</code><span>${FIELDS[i][0]}</span></div>`).join("")}</div>`;
        const list = `<h3 class="sub-h">${DP.icon("timestamp")}Next ${next.length} runs in ${u.esc(Intl.DateTimeFormat().resolvedOptions().timeZone || "your zone")}</h3><ol class="run-list">${next.map((d) => `<li><span class="mono">${u.esc(d.toLocaleString("en-GB", { weekday: "short", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }))}</span><span class="dim">${u.esc(u.relTime(d.getTime()))}</span></li>`).join("")}</ol>`;
        return { html: `<div class="cron-words">${u.esc(words)}</div>` + fieldTable + list, copy: words, pills: next.length ? `<span class="pill ok">Valid</span>` : `<span class="pill warn">Never runs</span>` };
      }
    }
  });
})();
