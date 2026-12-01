/* Time zone converter: pick a time in one zone, see it everywhere your team works */
(function () {
  const u = DP.u, $ = u.$;
  const ALL = [["Asia/Kolkata", "India"], ["UTC", "UTC"], ["Europe/London", "London"], ["Europe/Berlin", "Berlin"], ["Europe/Paris", "Paris"], ["Europe/Amsterdam", "Amsterdam"], ["Europe/Istanbul", "Istanbul"], ["Asia/Dubai", "Dubai"], ["Asia/Karachi", "Karachi"], ["Asia/Dhaka", "Dhaka"], ["Asia/Kathmandu", "Kathmandu"], ["Asia/Colombo", "Colombo"], ["Asia/Bangkok", "Bangkok"], ["Asia/Singapore", "Singapore"], ["Asia/Shanghai", "Shanghai"], ["Asia/Hong_Kong", "Hong Kong"], ["Asia/Tokyo", "Tokyo"], ["Asia/Seoul", "Seoul"], ["Australia/Sydney", "Sydney"], ["Pacific/Auckland", "Auckland"], ["Africa/Lagos", "Lagos"], ["Africa/Nairobi", "Nairobi"], ["America/Sao_Paulo", "São Paulo"], ["America/New_York", "New York"], ["America/Chicago", "Chicago"], ["America/Denver", "Denver"], ["America/Los_Angeles", "San Francisco"], ["America/Toronto", "Toronto"], ["America/Mexico_City", "Mexico City"]];
  const label = (tz) => (ALL.find((z) => z[0] === tz) || [tz, tz.split("/").pop().replace(/_/g, " ")])[1];
  function offsetMin(ms, tz) {
    const p = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(ms));
    const g = (t) => +p.find((x) => x.type === t).value;
    return (Date.UTC(g("year"), g("month") - 1, g("day"), g("hour") % 24, g("minute"), g("second")) - Math.floor(ms / 1000) * 1000) / 60000;
  }
  function wallToUtc(y, mo, d, h, mi, tz) {
    const guess = Date.UTC(y, mo - 1, d, h, mi);
    let off = offsetMin(guess, tz), utc = guess - off * 60000;
    const off2 = offsetMin(utc, tz); if (off2 !== off) utc = guess - off2 * 60000;
    return utc;
  }
  const fmtOff = (m) => "UTC" + (m >= 0 ? "+" : "−") + u.pad(Math.floor(Math.abs(m) / 60)) + ":" + u.pad(Math.abs(m) % 60);
  const localTz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return "UTC"; } })();

  DP.register({
    id: "timezone", cat: "time", icon: "timezone", name: "Time Zone Converter", short: "time zones",
    desc: "Pick a meeting time in one city and see it in every zone your team works in, with work hours marked.",
    keywords: "timezone time zone convert meeting ist utc pst est world clock",
    explain: "<p>Teams spread across India, Europe and the US lose hours to “is that your 3 PM or mine?”.</p><p>Choose a date, time and the zone it is in. Every other zone updates, shows its UTC offset, marks when it falls on a different day, and colours work hours (9 AM to 6 PM) so you can find a slot that suits everyone. Daylight saving changes are handled by your browser's time zone data.</p>",
    example: null,
    mount(body) {
      const saved = u.store.get("opt.timezone", null);
      const zones = saved && saved.zones ? saved.zones : ["Asia/Kolkata", "UTC", "Europe/London", "America/New_York", "America/Los_Angeles", "Asia/Singapore"];
      let fromTz = saved && saved.from ? saved.from : localTz;
      const now = new Date();
      body.innerHTML = `
        <div class="toolbar">
          <label class="field" for="tzDate">Date and time <input type="datetime-local" id="tzDate" value="${now.getFullYear()}-${u.pad(now.getMonth() + 1)}-${u.pad(now.getDate())}T${u.pad(now.getHours())}:${u.pad(Math.floor(now.getMinutes() / 15) * 15)}"></label>
          <label class="field" for="tzFrom">in <select id="tzFrom"></select></label>
          <button class="btn sm" type="button" data-now>${DP.icon("timestamp")}Now</button>
          <span class="grow"></span>
          <label class="field" for="tzAdd">Add a zone <select id="tzAdd"></select></label>
        </div>
        <div class="pane"><div class="pane-head"><h2>Around the world</h2><span class="meta" data-meta></span></div><div class="tz-list" data-list></div></div>`;
      const opts = (sel) => ALL.map(([tz, n]) => `<option value="${tz}"${tz === sel ? " selected" : ""}>${n} · ${tz}</option>`).join("") + (ALL.some((z) => z[0] === localTz) ? "" : `<option value="${localTz}"${localTz === sel ? " selected" : ""}>Your zone · ${localTz}</option>`);
      $("#tzFrom", body).innerHTML = opts(fromTz);
      $("#tzAdd", body).innerHTML = `<option value="">Choose…</option>` + ALL.map(([tz, n]) => `<option value="${tz}">${n}</option>`).join("");
      let lastText = "";
      function run() {
        u.store.set("opt.timezone", { zones, from: fromTz });
        const v = $("#tzDate", body).value; const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(v);
        const list = $("[data-list]", body);
        if (!m) { list.innerHTML = '<div class="empty">Pick a date and time.</div>'; return; }
        const utc = wallToUtc(+m[1], +m[2], +m[3], +m[4], +m[5], fromTz);
        const baseDay = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getTime();
        $("[data-meta]", body).textContent = new Date(utc).toISOString().replace(".000", "");
        const lines = [];
        list.innerHTML = zones.map((tz, i) => {
          const off = offsetMin(utc, tz), local = new Date(utc + off * 60000);
          const h = local.getUTCHours(), dayDiff = Math.round((Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - baseDay) / 864e5);
          const work = h >= 9 && h < 18 ? "ok" : h >= 7 && h < 22 ? "warn" : "bad";
          const time = `${u.pad(h)}:${u.pad(local.getUTCMinutes())}`;
          const date = local.toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
          lines.push(`${label(tz)}: ${time} ${date}`);
          return `<div class="tz-row${tz === fromTz ? " src" : ""}">
            <div class="tz-name"><b>${u.esc(label(tz))}</b><span class="dim mono">${u.esc(tz)} · ${fmtOff(off)}</span></div>
            <div class="tz-bar" aria-hidden="true"><i style="left:${(h * 60 + local.getUTCMinutes()) / 14.4}%"></i></div>
            <div class="tz-time"><span class="mono big-t">${time}</span><span class="dim">${u.esc(date)}</span>${dayDiff ? `<span class="pill info sm">${dayDiff > 0 ? "+" : ""}${dayDiff} day</span>` : ""}<span class="pill ${work} sm">${work === "ok" ? "work hours" : work === "warn" ? "early or late" : "night"}</span></div>
            <button class="copy" type="button" data-rm="${i}" aria-label="Remove ${u.attr(label(tz))}" title="Remove">${DP.icon("x")}</button>
          </div>`;
        }).join("");
        lastText = lines.join("\n");
        u.$$("[data-rm]", list).forEach((b) => b.addEventListener("click", () => { zones.splice(+b.dataset.rm, 1); run(); }));
      }
      $("#tzDate", body).addEventListener("input", run);
      $("#tzFrom", body).addEventListener("change", (e) => { fromTz = e.target.value; run(); });
      $("#tzAdd", body).addEventListener("change", (e) => { const v = e.target.value; if (v && !zones.includes(v)) zones.push(v); e.target.value = ""; run(); });
      $("[data-now]", body).addEventListener("click", () => { const n = new Date(); fromTz = localTz; $("#tzFrom", body).value = localTz; $("#tzDate", body).value = `${n.getFullYear()}-${u.pad(n.getMonth() + 1)}-${u.pad(n.getDate())}T${u.pad(n.getHours())}:${u.pad(n.getMinutes())}`; run(); });
      return { run, copy: () => lastText, get: () => "", set: () => run(), focus: () => $("#tzDate", body).focus(), clear: run };
    }
  });
})();
