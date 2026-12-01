/* Random picker: numbers, picks from a list, shuffles and team splits */
(function () {
  const u = DP.u, $ = u.$;
  DP.register({
    id: "random", cat: "generate", icon: "random", name: "Random Picker", short: "random picks",
    desc: "Fair random numbers, pick winners from a list, shuffle an order, or split people into teams.",
    keywords: "random number picker shuffle list teams dice coin lottery raffle standup order",
    explain: "<p>Who presents first at stand up? Which bug gets fixed next? Which three people win the raffle? A fair pick avoids arguments.</p><p>Every result uses your browser's secure random generator, so each option has exactly the same chance. Paste one name per line for picks, shuffles and teams.</p>",
    example: null,
    mount(body) {
      const o = Object.assign({ mode: "pick", min: 1, max: 100, count: 1, uniq: true, list: "Priya\nArjun\nSara\nKarthik\nMeera\nRohan\nZoya\nVikram", picks: 1, teams: 2 }, u.store.get("opt.random", {}));
      body.innerHTML = `
        <div class="toolbar">
          <div class="seg" role="group" aria-label="Mode" data-mode>${[["num", "Numbers"], ["pick", "Pick from list"], ["shuffle", "Shuffle"], ["teams", "Teams"], ["coin", "Coin and dice"]].map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${o.mode === v}">${l}</button>`).join("")}</div>
          <button class="btn primary" type="button" id="rnGo">${DP.icon("random")}Roll</button>
        </div>
        <div class="panes two">
          <div class="pane">
            <div data-f="num" class="form-grid"><label for="rnMin">From<input class="input mono" type="number" id="rnMin" value="${o.min}"></label><label for="rnMax">To<input class="input mono" type="number" id="rnMax" value="${o.max}"></label><label for="rnCount">How many<input class="input mono" type="number" id="rnCount" min="1" max="1000" value="${o.count}"></label><label class="check" for="rnUniq"><input type="checkbox" id="rnUniq"${o.uniq ? " checked" : ""}> No repeats</label></div>
            <div data-f="list"><div class="pane-head"><h2>One per line</h2><span class="meta" data-lc></span></div><textarea class="code mid" id="rnList" spellcheck="false">${u.esc(o.list)}</textarea></div>
            <div data-f="pick" class="form-grid"><label for="rnPicks">Winners<input class="input mono" type="number" id="rnPicks" min="1" value="${o.picks}"></label></div>
            <div data-f="teams" class="form-grid"><label for="rnTeams">Number of teams<input class="input mono" type="number" id="rnTeams" min="2" value="${o.teams}"></label></div>
            <div data-f="coin" class="pad dim">Flip a coin and roll two six sided dice.</div>
          </div>
          <div class="pane"><div class="pane-head"><h2>Result</h2><span class="grow"></span><span data-c></span></div><div class="rand-out" data-out></div></div>
        </div>`;
      let last = "";
      $("[data-c]", body).appendChild(u.copyBtn(() => last, "Copy result"));
      const items = () => $("#rnList", body).value.split("\n").map((x) => x.trim()).filter(Boolean);
      const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = u.rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
      function show() {
        u.$$("[data-f]", body).forEach((f) => (f.hidden = !(f.dataset.f === o.mode || (f.dataset.f === "list" && ["pick", "shuffle", "teams"].includes(o.mode)))));
        $("[data-lc]", body).textContent = items().length + " items";
      }
      function roll() {
        Object.assign(o, { min: +$("#rnMin", body).value, max: +$("#rnMax", body).value, count: +$("#rnCount", body).value || 1, uniq: $("#rnUniq", body).checked, list: $("#rnList", body).value, picks: +$("#rnPicks", body).value || 1, teams: +$("#rnTeams", body).value || 2 });
        u.store.set("opt.random", o); show();
        const out = $("[data-out]", body); let html = "";
        if (o.mode === "num") {
          const lo = Math.min(o.min, o.max), hi = Math.max(o.min, o.max), span = hi - lo + 1, n = u.clamp(o.count, 1, 1000);
          if (o.uniq && n > span) { out.innerHTML = DP.ui.msg({ t: "bad", text: `Only ${span} different numbers fit between ${lo} and ${hi}.` }); return; }
          const set = new Set(), arr = [];
          while (arr.length < n) { const x = lo + u.rand(span); if (o.uniq && set.has(x)) continue; set.add(x); arr.push(x); }
          last = arr.join(", "); html = `<div class="big-roll">${arr.slice(0, 60).map((x) => `<span class="mono">${x}</span>`).join("")}</div>`;
        } else if (o.mode === "pick") {
          const it = items(); if (!it.length) { out.innerHTML = '<div class="empty">Add some names.</div>'; return; }
          const w = shuffle(it).slice(0, u.clamp(o.picks, 1, it.length)); last = w.join(", ");
          html = `<div class="winners">${w.map((x, i) => `<div class="winner" style="--i:${i}"><b class="mono">${i + 1}</b>${u.esc(x)}</div>`).join("")}</div>`;
        } else if (o.mode === "shuffle") {
          const s = shuffle(items()); last = s.join("\n");
          html = `<ol class="shuf">${s.map((x, i) => `<li style="--i:${i}">${u.esc(x)}</li>`).join("")}</ol>`;
        } else if (o.mode === "teams") {
          const s = shuffle(items()), k = u.clamp(o.teams, 2, Math.max(2, s.length)), t = Array.from({ length: k }, () => []);
          s.forEach((x, i) => t[i % k].push(x)); last = t.map((g, i) => `Team ${i + 1}: ${g.join(", ")}`).join("\n");
          html = `<div class="teams">${t.map((g, i) => `<div class="team" style="--i:${i}"><b>Team ${i + 1}</b>${g.map((x) => `<span>${u.esc(x)}</span>`).join("")}</div>`).join("")}</div>`;
        } else {
          const coin = u.rand(2) ? "Heads" : "Tails", d1 = 1 + u.rand(6), d2 = 1 + u.rand(6), F = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
          last = `${coin}, dice ${d1} and ${d2}`; html = `<div class="big-roll"><span>${coin}</span><span class="die">${F[d1 - 1]}</span><span class="die">${F[d2 - 1]}</span><span class="mono">= ${d1 + d2}</span></div>`;
        }
        out.innerHTML = html;
      }
      u.$$("[data-mode] button", body).forEach((b) => b.addEventListener("click", () => { o.mode = b.dataset.v; u.$$("[data-mode] button", body).forEach((x) => x.setAttribute("aria-pressed", x === b)); roll(); }));
      $("#rnGo", body).addEventListener("click", roll);
      $("#rnList", body).addEventListener("input", show);
      roll();
      return { run: roll, copy: () => last, get: () => "", set: () => roll(), focus: () => $("#rnGo", body).focus(), clear: roll };
    }
  });
})();
