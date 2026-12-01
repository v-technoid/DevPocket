/* Date difference and date add/subtract calculator */
(function () {
  const u = DP.u, $ = u.$;
  const ymd = (d) => `${d.getFullYear()}-${u.pad(d.getMonth() + 1)}-${u.pad(d.getDate())}`;
  const parseD = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(s); return m ? new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) : null; };
  function ymdDiff(a, b) {
    let y = b.getFullYear() - a.getFullYear(), m = b.getMonth() - a.getMonth(), d = b.getDate() - a.getDate();
    if (d < 0) { m--; d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); }
    if (m < 0) { y--; m += 12; }
    return { y, m, d };
  }
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  DP.register({
    id: "date-diff", cat: "time", icon: "datediff", name: "Date Calculator", short: "date maths",
    desc: "Count the days, weeks and working days between two dates, or add and subtract time from a date.",
    keywords: "date difference days between calculator add subtract business days deadline age",
    explain: "<p>How many working days until the release? What date is 90 days after the invoice? How old is this account?</p><p>Pick two dates to get the gap in years, months and days, total days, and working days from Monday to Friday. Use the second panel to add or subtract days, weeks, months or years from any date. Public holidays are not included, since they differ by state and company.</p>",
    example: null,
    mount(body) {
      const today = new Date(), end = new Date(today.getFullYear(), 11, 31);
      body.innerHTML = `
        <div class="panes two">
          <div class="pane"><div class="pane-head"><h2>Between two dates</h2></div>
            <div class="form-grid pad">
              <label for="ddA">Start<input class="input mono" type="date" id="ddA" value="${ymd(today)}"></label>
              <label for="ddB">End<input class="input mono" type="date" id="ddB" value="${ymd(end)}"></label>
              <label class="check" for="ddInc"><input type="checkbox" id="ddInc"> Count the end date too</label>
            </div><div data-rows></div></div>
          <div class="pane"><div class="pane-head"><h2>Add or subtract</h2></div>
            <div class="form-grid pad">
              <label for="ddBase">From<input class="input mono" type="date" id="ddBase" value="${ymd(today)}"></label>
              <label for="ddN">Amount<input class="input mono" type="number" id="ddN" value="90"></label>
              <label for="ddUnit">Unit<select class="input" id="ddUnit"><option value="d">Days</option><option value="b">Working days</option><option value="w">Weeks</option><option value="m">Months</option><option value="y">Years</option></select></label>
            </div><div data-add></div></div>
        </div>`;
      let summary = "";
      function run() {
        const a = parseD($("#ddA", body).value), b = parseD($("#ddB", body).value), rows = $("[data-rows]", body);
        if (!a || !b) rows.innerHTML = '<div class="empty">Pick both dates.</div>';
        else {
          const [s, e] = a <= b ? [a, b] : [b, a];
          const inc = $("#ddInc", body).checked ? 1 : 0;
          const days = Math.round((Date.UTC(e.getFullYear(), e.getMonth(), e.getDate()) - Date.UTC(s.getFullYear(), s.getMonth(), s.getDate())) / 864e5) + inc;
          let work = 0; const c = new Date(s); for (let i = 0; i < days && i < 40000; i++) { const wd = c.getDay(); if (wd !== 0 && wd !== 6) work++; c.setDate(c.getDate() + 1); }
          const e2 = new Date(e); if (inc) e2.setDate(e2.getDate() + 1);
          const g = ymdDiff(s, e2);
          summary = [g.y && plural(g.y, "year"), g.m && plural(g.m, "month"), plural(g.d, "day")].filter(Boolean).join(", ");
          rows.innerHTML = ""; rows.appendChild(DP.ui.rows([
            { k: "Difference", v: summary, sub: a > b ? "End is before start, so the dates were swapped" : "" },
            { k: "Total days", v: days.toLocaleString() }, { k: "Weeks", v: `${Math.floor(days / 7)} weeks and ${plural(days % 7, "day")}` },
            { k: "Working days", v: work.toLocaleString(), sub: "Monday to Friday, holidays not counted" }, { k: "Weekend days", v: (days - work).toLocaleString() },
            { k: "Hours", v: (days * 24).toLocaleString() }, { k: "Minutes", v: (days * 1440).toLocaleString() }
          ]));
        }
        const base = parseD($("#ddBase", body).value), n = Math.round(+$("#ddN", body).value || 0), unit = $("#ddUnit", body).value, add = $("[data-add]", body);
        if (!base) { add.innerHTML = '<div class="empty">Pick a date.</div>'; return; }
        const r = new Date(base);
        if (unit === "d") r.setDate(r.getDate() + n);
        else if (unit === "w") r.setDate(r.getDate() + n * 7);
        else if (unit === "m") { const day = r.getDate(); r.setDate(1); r.setMonth(r.getMonth() + n); r.setDate(Math.min(day, new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate())); }
        else if (unit === "y") { const day = r.getDate(); r.setDate(1); r.setFullYear(r.getFullYear() + n); r.setDate(Math.min(day, new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate())); }
        else { let left = Math.abs(n); const dir = n < 0 ? -1 : 1; while (left > 0) { r.setDate(r.getDate() + dir); if (r.getDay() !== 0 && r.getDay() !== 6) left--; } }
        add.innerHTML = ""; add.appendChild(DP.ui.rows([
          { k: "Result", v: r.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) },
          { k: "ISO date", v: ymd(r) }, { k: "From today", v: u.relTime(new Date(r.getFullYear(), r.getMonth(), r.getDate(), 12).getTime()), copy: false }
        ]));
      }
      u.$$("input, select", body).forEach((x) => x.addEventListener("input", run));
      run();
      return { run, copy: () => summary, get: () => "", set: () => run(), focus: () => $("#ddA", body).focus(), clear: run };
    }
  });
})();
