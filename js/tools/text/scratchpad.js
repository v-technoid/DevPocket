/* Scratchpad: a few quick notes saved on this device */
(function () {
  const u = DP.u, $ = u.$;
  DP.register({
    id: "scratchpad", cat: "text", icon: "scratchpad", name: "Scratchpad", short: "the scratchpad",
    desc: "Quick notes for commands, IDs and half finished thoughts, saved in this browser as you type.",
    keywords: "scratchpad notes notepad memo clipboard temporary text",
    explain: "<p>Every developer needs somewhere to park a request ID, a SQL snippet or a list of things to check, without opening a new app or polluting a real file.</p><p>You get four pads. Everything saves as you type, only in this browser on this device. Clearing your browser data clears them too, so do not keep anything here you cannot lose.</p>",
    example: null,
    mount(body) {
      const pads = u.store.get("scratch", ["Request IDs to check\n- 7f3c2a91\n- 9b81e004\n\nTODO\n- rotate staging API key\n- reply to Arjun about cron", "", "", ""]);
      let cur = u.store.get("scratch.cur", 0), mono = u.store.get("scratch.mono", true);
      body.innerHTML = `
        <div class="toolbar">
          <div class="seg" role="group" aria-label="Notes" data-tabs>${pads.map((_, i) => `<button type="button" data-i="${i}">Note ${i + 1}</button>`).join("")}</div>
          <label class="check"><input type="checkbox" id="spMono"${mono ? " checked" : ""}> Monospace</label>
          <span class="grow"></span><span class="pill neutral" data-saved>Saved</span>
        </div>
        <div class="pane"><div class="pane-head"><h2 data-title>Note</h2><span class="meta" data-meta></span><span class="grow"></span><span data-c></span></div><textarea class="code scratch" id="spText" spellcheck="true" placeholder="Type anything. It saves as you go."></textarea></div>`;
      const ta = $("#spText", body);
      $("[data-c]", body).appendChild(u.copyBtn(() => ta.value, "Copy note"));
      const save = u.debounce(() => { pads[cur] = ta.value; u.store.set("scratch", pads); $("[data-saved]", body).textContent = "Saved"; }, 300);
      function show() {
        u.$$("[data-tabs] button", body).forEach((b) => b.setAttribute("aria-pressed", +b.dataset.i === cur));
        ta.value = pads[cur]; ta.classList.toggle("prose", !mono); meta();
        $("[data-title]", body).textContent = "Note " + (cur + 1);
      }
      const meta = () => { const w = (ta.value.match(/\S+/g) || []).length; $("[data-meta]", body).textContent = `${w} words · ${ta.value.length} characters`; };
      u.$$("[data-tabs] button", body).forEach((b) => b.addEventListener("click", () => { pads[cur] = ta.value; cur = +b.dataset.i; u.store.set("scratch.cur", cur); show(); }));
      ta.addEventListener("input", () => { $("[data-saved]", body).textContent = "Saving…"; meta(); save(); });
      $("#spMono", body).addEventListener("change", (e) => { mono = e.target.checked; u.store.set("scratch.mono", mono); show(); });
      show();
      return { run: show, copy: () => ta.value, get: () => "", set: (v) => { if (typeof v === "string" && v) { ta.value = (ta.value ? ta.value + "\n\n" : "") + v; pads[cur] = ta.value; u.store.set("scratch", pads); } show(); }, focus: () => ta.focus(), clear: () => { ta.value = ""; pads[cur] = ""; u.store.set("scratch", pads); show(); } };
    }
  });
})();
