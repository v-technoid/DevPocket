/* Focus timer (Pomodoro) with a progress ring and a gentle chime */
(function () {
  const u = DP.u, $ = u.$;
  const MODES = { focus: ["Focus", 25], short: ["Short break", 5], long: ["Long break", 15] };
  let state = null;
  DP.register({
    id: "focus", cat: "time", icon: "focus", name: "Focus Timer", short: "focus sessions",
    desc: "A Pomodoro style timer for deep work: 25 minutes on, short breaks between, with sessions counted.",
    keywords: "pomodoro focus timer countdown break productivity deep work",
    explain: "<p>The Pomodoro technique splits work into focused blocks, usually 25 minutes, with a 5 minute break after each and a longer break after four. It makes big tasks less daunting and protects your attention.</p><p>The timer keeps running if you open another tool, and the browser tab title shows the time left. A soft chime plays at the end. Change the lengths if 25 minutes does not suit the work.</p>",
    example: null,
    mount(body, api) {
      const cfg = Object.assign({ focus: 25, short: 5, long: 15 }, u.store.get("opt.focus", {}));
      state = state || { mode: "focus", left: cfg.focus * 60, running: false, end: 0, done: u.store.get("focus.done", { date: "", n: 0 }) };
      body.innerHTML = `
        <div class="focus">
          <div class="seg" role="group" aria-label="Mode" data-mode>${Object.keys(MODES).map((k) => `<button type="button" data-v="${k}">${MODES[k][0]}</button>`).join("")}</div>
          <div class="focus-ring" data-ring><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54"/><circle cx="60" cy="60" r="54" data-arc/></svg><div><b class="mono" data-time>25:00</b><span data-label>Focus</span></div></div>
          <div class="focus-btns"><button class="btn xl primary" type="button" data-go></button><button class="btn xl" type="button" data-reset>${DP.icon("reset")}Reset</button></div>
          <div class="pills" data-done></div>
          <div class="form-grid cols3 focus-cfg">${Object.keys(MODES).map((k) => `<label for="fc-${k}">${MODES[k][0]}, minutes<input class="input mono" type="number" id="fc-${k}" min="1" max="180" value="${cfg[k]}"></label>`).join("")}</div>
        </div>`;
      const total = () => cfg[state.mode] * 60;
      const fmt = (s) => `${u.pad(Math.floor(s / 60))}:${u.pad(Math.floor(s % 60))}`;
      function chime() { try { const c = new (window.AudioContext || window.webkitAudioContext)(); [660, 880, 990].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; o.connect(g); g.connect(c.destination); const t = c.currentTime + i * 0.22; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.15, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.6); o.start(t); o.stop(t + 0.62); }); } catch (e) {} }
      function paint() {
        if (state.running) state.left = Math.max(0, Math.round((state.end - Date.now()) / 1000));
        if (state.running && state.left === 0) {
          state.running = false; chime();
          if (state.mode === "focus") { const today = new Date().toDateString(); if (state.done.date !== today) state.done = { date: today, n: 0 }; state.done.n++; u.store.set("focus.done", state.done); u.toast("Focus session done. Take a break."); state.mode = state.done.n % 4 === 0 ? "long" : "short"; }
          else { u.toast("Break over. Ready to focus?"); state.mode = "focus"; }
          state.left = total();
        }
        if (!document.body.contains(body)) return;
        $("[data-time]", body).textContent = fmt(state.left);
        $("[data-label]", body).textContent = MODES[state.mode][0];
        $("[data-arc]", body).style.strokeDashoffset = String(339.3 * (1 - state.left / total()));
        $("[data-ring]", body).dataset.mode = state.mode;
        $("[data-go]", body).innerHTML = state.running ? `${DP.icon("pause")}Pause` : `${DP.icon("play")}${state.left < total() ? "Resume" : "Start"}`;
        u.$$("[data-mode] button", body).forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === state.mode));
        const n = state.done.date === new Date().toDateString() ? state.done.n : 0;
        $("[data-done]", body).innerHTML = `<span class="pill neutral">${n} ${n === 1 ? "session" : "sessions"} today</span>` + "●".repeat(n % 4).split("").map(() => `<span class="pill ok sm">●</span>`).join("");
      }
      function tick() { paint(); document.title = state.running ? `${fmt(state.left)} · ${MODES[state.mode][0]}` : "DevPocket"; }
      if (!DP._focusTimer) DP._focusTimer = setInterval(tick, 500);
      $("[data-go]", body).addEventListener("click", () => { if (state.running) { state.running = false; } else { state.running = true; state.end = Date.now() + state.left * 1000; } paint(); });
      $("[data-reset]", body).addEventListener("click", () => { state.running = false; state.left = total(); paint(); document.title = "DevPocket"; });
      u.$$("[data-mode] button", body).forEach((b) => b.addEventListener("click", () => { state.mode = b.dataset.v; state.running = false; state.left = total(); paint(); }));
      Object.keys(MODES).forEach((k) => $("#fc-" + k, body).addEventListener("input", (e) => { cfg[k] = u.clamp(+e.target.value || 1, 1, 180); u.store.set("opt.focus", cfg); if (!state.running) state.left = total(); paint(); }));
      paint();
      return { run: paint, copy: () => fmt(state.left), get: () => "", set: () => paint(), focus: () => $("[data-go]", body).focus(), clear: () => $("[data-reset]", body).click() };
    }
  });
})();
