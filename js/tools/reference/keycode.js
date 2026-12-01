/* Keyboard event viewer: key, code, keyCode and modifiers for any key press */
(function () {
  const u = DP.u, $ = u.$;
  DP.register({
    id: "keycode", cat: "reference", icon: "keycode", name: "Key Code Viewer", short: "keyboard events",
    desc: "Press any key to see its event.key, event.code, keyCode and modifiers, with a ready if statement.",
    keywords: "keycode key code keyboard event javascript shortcut keydown which",
    explain: "<p>JavaScript keyboard events describe each key press in several ways. <code>event.key</code> is the character or name, like <code>a</code> or <code>Enter</code>, and depends on the keyboard layout. <code>event.code</code> is the physical key, like <code>KeyA</code>, and stays the same on any layout. <code>keyCode</code> is old and deprecated, but still appears in older code.</p><p>Click the box and press a key. Use <code>code</code> for game controls and shortcuts based on position, and <code>key</code> for typed text.</p>",
    example: null,
    mount(body, api) {
      body.innerHTML = `
        <div class="key-stage" tabindex="0" data-stage aria-label="Press any key">
          <div class="key-big" data-big><span class="mono">?</span></div>
          <p data-hint>Click here, then press any key</p>
          <div class="pills" data-mods></div>
        </div>
        <div class="panes two">
          <div class="pane"><div class="pane-head"><h2>Event details</h2></div><div data-rows><div class="empty">Waiting for a key.</div></div></div>
          <div class="pane"><div class="pane-head"><h2>Recent keys</h2></div><div class="key-hist" data-hist></div></div>
        </div>`;
      const stage = $("[data-stage]", body), hist = [];
      let snippet = "";
      const name = (k) => (k === " " ? "Space" : k.length === 1 ? k.toUpperCase() : k);
      function onKey(e) {
        if (!document.body.contains(body)) return false;
        if (document.activeElement !== stage) return false;
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") return false;
        e.preventDefault();
        $("[data-big]", body).innerHTML = `<span class="mono">${u.esc(name(e.key))}</span>`;
        $("[data-big]", body).classList.remove("pop-k"); void $("[data-big]", body).offsetWidth; $("[data-big]", body).classList.add("pop-k");
        $("[data-hint]", body).textContent = `${e.code || "Unknown key"} · keyCode ${e.keyCode}`;
        $("[data-mods]", body).innerHTML = ["ctrlKey", "shiftKey", "altKey", "metaKey"].map((m) => `<span class="pill ${e[m] ? "ok" : "neutral"} sm">${m.replace("Key", "")}</span>`).join("") + (e.repeat ? '<span class="pill warn sm">repeat</span>' : "");
        const mods = [e.ctrlKey && "e.ctrlKey", e.metaKey && "e.metaKey", e.altKey && "e.altKey", e.shiftKey && e.key.length > 1 && "e.shiftKey"].filter(Boolean);
        snippet = `if (${mods.concat([`e.key === ${JSON.stringify(e.key)}`]).join(" && ")}) {\n  // …\n}`;
        const rows = $("[data-rows]", body); rows.innerHTML = "";
        rows.appendChild(DP.ui.rows([
          { k: "event.key", v: e.key === " " ? '" "' : e.key, sub: "The character or key name. Changes with keyboard layout" },
          { k: "event.code", v: e.code, sub: "The physical key. Same on every layout" },
          { k: "keyCode", v: String(e.keyCode), sub: "Deprecated, kept for old code" },
          { k: "location", v: ["Standard", "Left", "Right", "Numpad"][e.location] || String(e.location), copy: false },
          { k: "if statement", v: snippet, html: `<pre class="inline-pre">${u.esc(snippet)}</pre>` }
        ]));
        hist.unshift(name(e.key) + "  ·  " + e.code); hist.length = Math.min(hist.length, 12);
        $("[data-hist]", body).innerHTML = hist.map((h, i) => `<div class="kh${i === 0 ? " now" : ""}"><span class="mono">${u.esc(h)}</span></div>`).join("");
        return true;
      }
      DP.keyCapture = onKey;
      api.onLeave(() => { if (DP.keyCapture === onKey) DP.keyCapture = null; });
      setTimeout(() => stage.focus(), 50);
      return { run() {}, copy: () => snippet, get: () => "", set() {}, focus: () => stage.focus(), clear: () => { hist.length = 0; $("[data-hist]", body).innerHTML = ""; } };
    }
  });
})();
