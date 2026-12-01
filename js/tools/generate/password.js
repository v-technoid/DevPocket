/* Password, passphrase and PIN generator with strength estimates */
(function () {
  const u = DP.u, $ = u.$;
  const WORDS = "acid acorn actor agent album alarm alley amber angle ankle apple april arena armor arrow atlas attic audio aunt autumn award bacon badge bagel baker bamboo banjo barn basil beach beard bench berry bison blade blaze bloom board bonus boost brave bread brick bride brook brush bunny cabin cable cactus camel canal candy canoe canyon cargo carrot castle cedar chalk charm chess chief chili cider cinema circus civic clay cliff clock cloud clover coast cobra cocoa comet coral couch cozy crane crisp crown cubic curry daisy dance delta denim depot diary dingo disco dolphin donut dove dragon dream drift drum eagle earth easel echo eclipse elbow elder ember emoji engine epic equal evening fable falcon fancy fern ferry fever fiber field fig flame flask fleet flint flute focus forest fossil fox frost fruit galaxy garlic gecko gem ginger glass globe glow goat golden grape gravy guava guitar habit harbor harvest hazel heron hiking honey hotel humble icon igloo index indigo iron island ivory jacket jade jaguar jazz jelly jewel jolly juice jungle karma kayak kettle kiwi koala ladder lagoon lamp laser lava lemon lilac lime linen lion lotus lucky lunar lyric mango maple marble meadow melon mentor metro mint mirror mocha monsoon moose mosaic motor mural nectar neon nest noble nomad north novel nutmeg oasis ocean olive omega onion opera orbit orchid otter oyster paddle palace panda paper parrot pasta peach pebble pepper piano pilot pixel planet plaza plum poem polar pony potato prism pulse puma quartz quest quiet quill rabbit radar radio raven razor reef relic ribbon rider river robin rocket rose ruby rumba saffron sail salad salmon sandal saturn scarf scout shadow shell sierra silk silver sketch sky slate smoke snow solar sonic spice spiral spoon spruce squid star stone storm sugar summit sunny swan tango tea temple thunder tiger timber toast topaz torch tower trail tulip tundra turtle twig umbrella unity urban valley vanilla velvet violet visor vivid volcano wafer walnut wave willow window winter wizard wolf yacht yarn yeti yoga zebra zenith zesty zinc".split(" ");
  const SETS = { lower: "abcdefghijklmnopqrstuvwxyz", upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ", digits: "0123456789", symbols: "!@#$%^&*()-_=+[]{};:,.?/~" };
  const AMBIG = /[Il1O0o|`'"]/g;
  function crack(bits) {
    const sec = Math.pow(2, bits) / 1e10 / 2;
    if (sec < 1) return "instantly";
    const units = [["centuries", 3153600000], ["years", 31536000], ["days", 86400], ["hours", 3600], ["minutes", 60], ["seconds", 1]];
    for (const [n, s] of units) if (sec >= s) { const v = sec / s; return v > 1e6 ? "longer than the age of the universe" : "about " + (v >= 100 ? Math.round(v).toLocaleString() : v.toFixed(v < 10 ? 1 : 0)) + " " + n; }
  }
  const grade = (bits) => (bits < 40 ? ["bad", "Weak"] : bits < 60 ? ["warn", "Fair"] : bits < 80 ? ["ok", "Strong"] : ["ok", "Excellent"]);

  DP.register({
    id: "password", cat: "generate", icon: "password", name: "Password Generator", short: "password generation",
    desc: "Create strong random passwords, easy to type passphrases or PINs, with an honest strength estimate.",
    keywords: "password passphrase pin generate random secure strong secret",
    explain: "<p>Strong passwords are long and random. A <b>passphrase</b> like <code>Maple-Comet-Tulip-Radar-71</code> is easier to type and remember, and five random words are about as strong as a 12 character random password.</p><p>Strength is shown in bits of entropy and an estimate of how long it would take an attacker making 10 billion guesses a second. Everything is generated with your browser's secure random generator and never leaves this tab.</p>",
    example: null,
    mount(body) {
      const o = Object.assign({ mode: "random", len: 20, lower: true, upper: true, digits: true, symbols: true, ambig: true, words: 5, sep: "-", capw: true, num: true, pin: 6 }, u.store.get("opt.password", {}));
      body.innerHTML = `
        <div class="toolbar">
          <div class="seg" role="group" aria-label="Type" data-mode>${[["random", "Random"], ["phrase", "Passphrase"], ["pin", "PIN"]].map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${o.mode === v}">${l}</button>`).join("")}</div>
          <span data-g="random" class="toolbar-group">
            <label class="field range" for="pwLen">Length <input type="range" id="pwLen" min="8" max="64" value="${o.len}"><output class="mono" data-lenv>${o.len}</output></label>
            <label class="check"><input type="checkbox" data-k="lower"${o.lower ? " checked" : ""}> a to z</label>
            <label class="check"><input type="checkbox" data-k="upper"${o.upper ? " checked" : ""}> A to Z</label>
            <label class="check"><input type="checkbox" data-k="digits"${o.digits ? " checked" : ""}> 0 to 9</label>
            <label class="check"><input type="checkbox" data-k="symbols"${o.symbols ? " checked" : ""}> Symbols</label>
            <label class="check"><input type="checkbox" data-k="ambig"${o.ambig ? " checked" : ""}> Skip look alikes (l 1 O 0)</label>
          </span>
          <span data-g="phrase" class="toolbar-group">
            <label class="field range" for="pwWords">Words <input type="range" id="pwWords" min="3" max="10" value="${o.words}"><output class="mono" data-wv>${o.words}</output></label>
            <label class="field" for="pwSep">Separator <select id="pwSep">${[["-", "Dash"], [".", "Dot"], ["_", "Underscore"], [" ", "Space"], ["", "None"]].map(([v, l]) => `<option value="${v}"${o.sep === v ? " selected" : ""}>${l}</option>`).join("")}</select></label>
            <label class="check"><input type="checkbox" data-k="capw"${o.capw ? " checked" : ""}> Capitalise</label>
            <label class="check"><input type="checkbox" data-k="num"${o.num ? " checked" : ""}> Add a number</label>
          </span>
          <span data-g="pin" class="toolbar-group">
            <label class="field range" for="pwPin">Digits <input type="range" id="pwPin" min="4" max="12" value="${o.pin}"><output class="mono" data-pv>${o.pin}</output></label>
          </span>
          <button class="btn primary" type="button" id="pwGo">${DP.icon("refresh")}New set</button>
        </div>
        <div class="pane"><div class="pane-head"><h2>Pick one</h2><span class="meta" data-meta></span></div><div class="pw-list" data-list></div></div>`;
      let first = "";
      function one() {
        if (o.mode === "pin") { let s = ""; for (let i = 0; i < o.pin; i++) s += u.rand(10); return { s, bits: o.pin * Math.log2(10) }; }
        if (o.mode === "phrase") {
          const w = []; for (let i = 0; i < o.words; i++) { let x = u.pick(WORDS); if (o.capw) x = u.cap(x); w.push(x); }
          let bits = o.words * Math.log2(WORDS.length);
          if (o.num) { w.push(String(10 + u.rand(90))); bits += Math.log2(90); }
          return { s: w.join(o.sep), bits };
        }
        let pool = ""; const groups = [];
        ["lower", "upper", "digits", "symbols"].forEach((k) => { if (o[k]) { let set = SETS[k]; if (o.ambig) set = set.replace(AMBIG, ""); pool += set; groups.push(set); } });
        if (!pool) return { s: "", bits: 0 };
        let chars;
        do { chars = Array.from({ length: o.len }, () => pool[u.rand(pool.length)]); } while (o.len >= groups.length && !groups.every((g) => chars.some((c) => g.includes(c))));
        return { s: chars.join(""), bits: o.len * Math.log2(pool.length) };
      }
      function gen() {
        u.store.set("opt.password", o);
        u.$$("[data-g]", body).forEach((g) => (g.hidden = g.dataset.g !== o.mode));
        const list = $("[data-list]", body); list.innerHTML = "";
        const items = Array.from({ length: 6 }, one);
        first = items[0].s;
        if (!first) { list.innerHTML = DP.ui.msg({ t: "bad", text: "Pick at least one character set." }); return; }
        const [, label] = grade(items[0].bits);
        $("[data-meta]", body).textContent = `${Math.round(items[0].bits)} bits · ${label}`;
        items.forEach((it, i) => {
          const [cls, lab] = grade(it.bits);
          const row = u.el(`<div class="pw-row${i === 0 ? " first" : ""}"><code class="pw">${u.esc(it.s)}</code><div class="pw-meta"><div class="meter ${cls}" style="--p:${Math.min(100, (it.bits / 128) * 100)}%"><i></i></div><span>${lab} · ${Math.round(it.bits)} bits · cracked in ${u.esc(crack(it.bits))}</span></div></div>`);
          row.appendChild(u.copyBtn(it.s, "Copy password"));
          list.appendChild(row);
        });
      }
      u.$$("[data-mode] button", body).forEach((b) => b.addEventListener("click", () => { o.mode = b.dataset.v; u.$$("[data-mode] button", body).forEach((x) => x.setAttribute("aria-pressed", x === b)); gen(); }));
      u.$$("[data-k]", body).forEach((c) => c.addEventListener("change", () => { o[c.dataset.k] = c.checked; gen(); }));
      $("#pwLen", body).addEventListener("input", (e) => { o.len = +e.target.value; $("[data-lenv]", body).textContent = o.len; gen(); });
      $("#pwWords", body).addEventListener("input", (e) => { o.words = +e.target.value; $("[data-wv]", body).textContent = o.words; gen(); });
      $("#pwPin", body).addEventListener("input", (e) => { o.pin = +e.target.value; $("[data-pv]", body).textContent = o.pin; gen(); });
      $("#pwSep", body).addEventListener("change", (e) => { o.sep = e.target.value; gen(); });
      $("#pwGo", body).addEventListener("click", gen);
      gen();
      return { run: gen, copy: () => first, get: () => "", set: () => gen(), focus: () => $("#pwGo", body).focus(), clear: gen };
    }
  });
})();
