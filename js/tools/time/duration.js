/* Duration converter: ISO 8601, 1h30m, 01:30:00, seconds and milliseconds */
(function () {
  const u = DP.u;
  const UNIT = { ms: 0.001, millisecond: 0.001, s: 1, sec: 1, second: 1, m: 60, min: 60, minute: 60, h: 3600, hr: 3600, hour: 3600, d: 86400, day: 86400, w: 604800, week: 604800, y: 31536000, year: 31536000 };
  function parse(s) {
    s = s.trim();
    let m;
    if ((m = /^(-)?P(?:(\d+(?:[.,]\d+)?)Y)?(?:(\d+(?:[.,]\d+)?)M)?(?:(\d+(?:[.,]\d+)?)W)?(?:(\d+(?:[.,]\d+)?)D)?(?:T(?:(\d+(?:[.,]\d+)?)H)?(?:(\d+(?:[.,]\d+)?)M)?(?:(\d+(?:[.,]\d+)?)S)?)?$/i.exec(s)) && s.length > 1) {
      const n = (x) => (x ? parseFloat(x.replace(",", ".")) : 0);
      return { sec: (m[1] ? -1 : 1) * (n(m[2]) * 31536000 + n(m[3]) * 2592000 + n(m[4]) * 604800 + n(m[5]) * 86400 + n(m[6]) * 3600 + n(m[7]) * 60 + n(m[8])), from: "ISO 8601", approx: !!(m[2] || m[3]) };
    }
    if ((m = /^(-)?(?:(\d+):)?(\d{1,2}):(\d{1,2})(?:\.(\d+))?$/.exec(s))) return { sec: (m[1] ? -1 : 1) * ((+m[2] || 0) * 3600 + +m[3] * 60 + +m[4] + (m[5] ? +("0." + m[5]) : 0)), from: "clock time" };
    if ((m = /^-?\d+(\.\d+)?$/.exec(s))) return { sec: +s, from: "seconds" };
    const re = /(-?\d+(?:\.\d+)?)\s*(ms|milliseconds?|s|secs?|seconds?|m|mins?|minutes?|h|hrs?|hours?|d|days?|w|weeks?|y|years?)\b/gi;
    let total = 0, hit = false;
    while ((m = re.exec(s))) { hit = true; const k = m[2].toLowerCase().replace(/s$/, "").replace(/^(milli)?second$/, (x) => (x.startsWith("milli") ? "millisecond" : "second")); total += +m[1] * (UNIT[k] || UNIT[k.replace(/s$/, "")] || 0); }
    if (hit) return { sec: total, from: "words" };
    throw new Error("I can't read that duration");
  }
  function iso(sec) {
    const neg = sec < 0; sec = Math.abs(sec);
    const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), mi = Math.floor((sec % 3600) / 60), s = +(sec % 60).toFixed(3);
    let out = "P" + (d ? d + "D" : "");
    if (h || mi || s || !d) out += "T" + (h ? h + "H" : "") + (mi ? mi + "M" : "") + (s || (!h && !mi) ? s + "S" : "");
    return (neg ? "-" : "") + out;
  }
  function human(sec) {
    const parts = [], a = Math.abs(sec);
    [["day", 86400], ["hour", 3600], ["minute", 60], ["second", 1]].forEach(([n, v]) => { const q = Math.floor((a - parts.reduce((x, p) => x + p[1] * p[2], 0)) / v); if (q) parts.push([n, q, v]); });
    const ms = Math.round((a % 1) * 1000);
    const txt = parts.map(([n, q]) => `${q} ${n}${q === 1 ? "" : "s"}`).concat(ms ? [`${ms} ms`] : []);
    return (sec < 0 ? "minus " : "") + (txt.join(", ") || "0 seconds");
  }
  DP.register({
    id: "duration", cat: "time", icon: "duration", name: "Duration Converter", short: "durations",
    desc: "Convert durations between ISO 8601 (PT1H30M), 1h 30m, 01:30:00, seconds and milliseconds.",
    keywords: "duration iso 8601 pt1h time span seconds milliseconds hours convert timeout ttl",
    explain: "<p>Durations hide in config files and APIs in many shapes: <code>PT1H30M</code> in JSON and YouTube APIs, <code>90m</code> in Go and Kubernetes, <code>5400000</code> milliseconds in JavaScript timeouts, and <code>01:30:00</code> in logs.</p><p>Paste any of them and get all the others. Months and years in ISO durations are treated as 30 and 365 days, which is flagged when it matters.</p>",
    example: "PT1H30M15S",
    detect(s) { return /^-?P(\d|T\d)[\dYMWDTHS.,]*$/i.test(s) ? { score: 88, why: "An ISO 8601 duration", sub: "Convert it to seconds and words" } : null; },
    transform: {
      input: { label: "Duration", placeholder: "PT1H30M, 1h 30m, 01:30:00, 90 minutes or 5400", size: "tiny" },
      layout: "stack", outputLabel: "Every form",
      run(src) {
        let r; try { r = parse(src); } catch (e) { return { msg: { t: "bad", text: e.message + ". Try PT1H30M, 1h 30m, 01:30:00 or a number of seconds." } }; }
        const s = r.sec, a = Math.abs(s);
        const hms = `${s < 0 ? "-" : ""}${u.pad(Math.floor(a / 3600))}:${u.pad(Math.floor((a % 3600) / 60))}:${u.pad(Math.floor(a % 60))}`;
        return {
          rows: [
            { k: "In words", v: human(s) }, { k: "ISO 8601", v: iso(s) }, { k: "Clock", v: hms }, { k: "Seconds", v: String(+s.toFixed(3)) }, { k: "Milliseconds", v: String(Math.round(s * 1000)) },
            { k: "Minutes", v: String(+(s / 60).toFixed(4)) }, { k: "Hours", v: String(+(s / 3600).toFixed(4)) }, { k: "Days", v: String(+(s / 86400).toFixed(4)) },
            { k: "Go and Kubernetes", v: (s < 0 ? "-" : "") + [[Math.floor(a / 3600), "h"], [Math.floor((a % 3600) / 60), "m"], [+(a % 60).toFixed(3), "s"]].filter(([n]) => n).map(([n, x]) => n + x).join("") || "0s" }
          ],
          meta: "Read as " + r.from, msg: r.approx ? { t: "warn", text: "Months count as 30 days and years as 365 days, so the result is approximate." } : null
        };
      }
    }
  });
})();
