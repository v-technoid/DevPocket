/* Shared UI building blocks for tools.
   Most tools are "input in, result out". They describe themselves with a
   `transform` object and DP.ui.transform builds the whole screen for them:
   option controls, input pane, output pane, copy buttons, errors, history hooks. */
(function () {
  "use strict";
  const u = DP.u, ui = (DP.ui = {});

  /* Message strip: {t:'ok'|'bad'|'warn'|'info', text, html} */
  ui.msg = function (m) {
    if (!m) return "";
    const ic = { ok: "check", bad: "x", warn: "help", info: "zap" }[m.t] || "zap";
    return `<div class="msg ${m.t}">${DP.icon(ic)}<div class="msg-body">${m.html != null ? m.html : u.esc(m.text)}</div></div>`;
  };

  /* Copyable rows: [{k, v, sub, html, copy:false}] */
  ui.rows = function (rows) {
    const box = document.createElement("div");
    box.className = "rows";
    rows.forEach((r) => {
      if (!r) return;
      const row = u.el(`<div class="row${r.cls ? " " + r.cls : ""}"><span class="lbl">${u.esc(r.k)}</span><span class="val${r.plain ? " plain" : ""}">${r.html != null ? r.html : u.esc(r.v)}${r.sub ? `<span class="sub">${u.esc(r.sub)}</span>` : ""}</span></div>`);
      if (r.copy !== false && (r.v != null && r.v !== "")) row.appendChild(u.copyBtn(() => String(r.v), "Copy " + r.k));
      else row.appendChild(u.el('<span class="copy-spacer"></span>'));
      box.appendChild(row);
    });
    return box;
  };

  /* Let a pane accept dropped files */
  ui.droppable = function (target, onFile) {
    ["dragenter", "dragover"].forEach((ev) => target.addEventListener(ev, (e) => { e.preventDefault(); target.classList.add("dragging"); }));
    ["dragleave", "drop"].forEach((ev) => target.addEventListener(ev, (e) => { if (ev === "dragleave" && target.contains(e.relatedTarget)) return; target.classList.remove("dragging"); }));
    target.addEventListener("drop", (e) => { e.preventDefault(); const f = e.dataTransfer.files && e.dataTransfer.files[0]; if (f) onFile(f); });
  };
  ui.readFile = function (f, as, cb) {
    if (f.size > 10 * 1024 * 1024) { u.toast("That file is over 10 MB. Try a smaller one."); return; }
    const r = new FileReader();
    r.onload = () => cb(r.result);
    as === "dataurl" ? r.readAsDataURL(f) : r.readAsText(f);
  };

  /* One option control */
  function control(op, value) {
    const id = "op-" + op.id;
    const lab = op.label ? `<span>${u.esc(op.label)}</span>` : "";
    switch (op.type) {
      case "seg":
        return `<div class="seg" role="group" aria-label="${u.attr(op.label || op.id)}" data-op="${op.id}">${op.choices.map(([v, l]) => `<button type="button" data-v="${u.attr(v)}" aria-pressed="${String(v) === String(value)}">${u.esc(l)}</button>`).join("")}</div>`;
      case "select":
        return `<label class="field" for="${id}">${lab}<select id="${id}" data-op="${op.id}">${op.choices.map(([v, l]) => `<option value="${u.attr(v)}"${String(v) === String(value) ? " selected" : ""}>${u.esc(l)}</option>`).join("")}</select></label>`;
      case "check":
        return `<label class="check" for="${id}"><input type="checkbox" id="${id}" data-op="${op.id}"${value ? " checked" : ""}> ${u.esc(op.label)}</label>`;
      case "number":
        return `<label class="field" for="${id}">${lab}<input type="number" id="${id}" data-op="${op.id}" value="${u.attr(value)}"${op.min != null ? ` min="${op.min}"` : ""}${op.max != null ? ` max="${op.max}"` : ""}${op.step != null ? ` step="${op.step}"` : ""}></label>`;
      case "range":
        return `<label class="field range" for="${id}">${lab}<input type="range" id="${id}" data-op="${op.id}" value="${u.attr(value)}" min="${op.min}" max="${op.max}" step="${op.step || 1}"><output class="mono" data-for="${op.id}">${u.esc(value)}${op.unit || ""}</output></label>`;
      case "text":
        return `<label class="field${op.wide ? " wide" : ""}" for="${id}">${lab}<input type="text" id="${id}" data-op="${op.id}" value="${u.attr(value)}" placeholder="${u.attr(op.placeholder || "")}" spellcheck="false" autocomplete="off"${op.mono ? ' class="mono"' : ""}></label>`;
      case "color":
        return `<label class="field" for="${id}">${lab}<input type="color" id="${id}" data-op="${op.id}" value="${u.attr(value)}"></label>`;
    }
    return "";
  }

  /* Build a complete transform tool. Returns the tool api used by the app shell. */
  ui.transform = function (t, body, api) {
    const T = t.transform;
    const ops = T.options || [];
    const saved = u.store.get("opt." + t.id, {});
    const o = {};
    ops.forEach((op) => { o[op.id] = saved[op.id] !== undefined && op.persist !== false ? saved[op.id] : op.value; });
    const hasInput = T.input !== false;
    const I = T.input || {};
    const layout = T.layout || (hasInput ? "two" : "stack");

    body.innerHTML = `
      ${ops.length || T.generate ? `<div class="toolbar">${ops.map((op) => control(op, o[op.id])).join("")}${T.generate ? `<button class="btn primary" type="button" data-gen>${DP.icon("refresh")}${u.esc(T.generate === true ? "Generate" : T.generate)}</button>` : ""}</div>` : ""}
      <div class="panes ${layout}">
        ${hasInput ? `<div class="pane" data-in-pane>
          <div class="pane-head"><h2>${u.esc(I.label || "Input")}</h2><span class="meta" data-in-meta></span><span class="grow"></span>${I.drop ? `<span class="drop-hint">${DP.icon("upload")}Drop a file</span>` : ""}${T.swap ? `<button class="btn sm ghost" type="button" data-swap title="Use the output as input and flip direction">${DP.icon("swap")}Swap</button>` : ""}</div>
          <textarea class="code ${I.size || ""}" data-in spellcheck="false" autocomplete="off" aria-label="${u.attr(I.label || "Input")}" placeholder="${u.attr(I.placeholder || "")}"></textarea>
          <div data-msg></div>
        </div>` : ""}
        <div class="pane" data-out-pane>
          <div class="pane-head"><h2>${u.esc(T.outputLabel || "Output")}</h2><span class="meta" data-meta></span><span data-pills class="pills"></span><span class="grow"></span><span data-copy></span></div>
          ${hasInput ? "" : "<div data-msg></div>"}
          <div data-out class="out-body"></div>
        </div>
      </div>`;

    const inp = u.$("[data-in]", body), out = u.$("[data-out]", body), msgBox = u.$("[data-msg]", body);
    let last = null, token = 0;
    u.$("[data-copy]", body).appendChild(u.copyBtn(() => primary(), "Copy result"));

    function primary() {
      if (!last) return "";
      if (last.copy != null) return last.copy;
      if (last.out != null) return last.out;
      if (last.rows && last.rows[0]) return last.rows.find((r) => r && r.v != null).v;
      return "";
    }
    function render(res) {
      last = res || {};
      msgBox.innerHTML = ui.msg(last.msg);
      u.$("[data-meta]", body).textContent = last.meta || "";
      u.$("[data-pills]", body).innerHTML = last.pills || "";
      out.innerHTML = "";
      if (last.rows && last.rows.length) out.appendChild(ui.rows(last.rows));
      if (last.out != null) {
        const pre = document.createElement("pre");
        pre.className = "code-out" + (T.nowrap ? " nowrap" : "") + (last.rows && last.rows.length ? " after-rows" : "");
        pre.tabIndex = 0;
        if (last.out === "") pre.innerHTML = `<span class="ph">${u.esc(T.empty || "The result shows up here.")}</span>`;
        else if (last.lang === "json") pre.innerHTML = u.hlJSON(last.out);
        else pre.textContent = last.out;
        out.appendChild(pre);
      }
      if (last.html) out.insertAdjacentHTML("beforeend", `<div class="html-out">${last.html}</div>`);
      if (last.after) last.after(out);
      if (!last.rows && last.out == null && !last.html) out.innerHTML = `<div class="empty">${u.esc(T.empty || "The result shows up here.")}</div>`;
    }
    function run() {
      const value = hasInput ? inp.value : "";
      if (hasInput) {
        const n = u.enc.encode(value).length;
        u.$("[data-in-meta]", body).textContent = value ? (value.split("\n").length > 1 ? value.split("\n").length + " lines · " : "") + u.bytes(n) : "";
      }
      if (hasInput && !value.trim() && !T.allowEmpty) { render({ out: T.rowsOnly ? undefined : "" }); if (T.rowsOnly) out.innerHTML = `<div class="empty">${u.esc(T.empty || "The result shows up here.")}</div>`; return; }
      const my = ++token;
      let res;
      try { res = T.run(value, o, { body }); }
      catch (e) { res = { msg: { t: "bad", text: e.message || String(e) } }; console.warn(e); }
      if (res && typeof res.then === "function") res.then((r) => { if (my === token) render(r); }, (e) => { if (my === token) render({ msg: { t: "bad", text: e.message } }); });
      else render(res);
    }
    const runSoon = u.debounce(run, T.slow ? 220 : 60);

    function syncControls() {
      ops.forEach((op) => {
        const c = u.$(`[data-op="${op.id}"]`, body);
        if (!c) return;
        if (op.type === "seg") u.$$("button", c).forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === String(o[op.id])));
        else if (op.type === "check") c.checked = !!o[op.id];
        else c.value = o[op.id];
        const outEl = u.$(`output[data-for="${op.id}"]`, body);
        if (outEl) outEl.textContent = o[op.id] + (op.unit || "");
      });
    }
    function saveOpts() { const keep = {}; ops.forEach((op) => { if (op.persist !== false) keep[op.id] = o[op.id]; }); u.store.set("opt." + t.id, keep); }

    ops.forEach((op) => {
      const c = u.$(`[data-op="${op.id}"]`, body);
      if (!c) return;
      if (op.type === "seg") u.$$("button", c).forEach((b) => b.addEventListener("click", () => { o[op.id] = typeof op.value === "number" ? +b.dataset.v : b.dataset.v; syncControls(); saveOpts(); run(); }));
      else c.addEventListener(op.type === "text" || op.type === "range" || op.type === "number" || op.type === "color" ? "input" : "change", () => {
        o[op.id] = op.type === "check" ? c.checked : op.type === "number" || op.type === "range" ? (c.value === "" ? "" : +c.value) : c.value;
        syncControls(); saveOpts(); op.type === "text" ? runSoon() : run();
      });
    });
    const gen = u.$("[data-gen]", body);
    if (gen) gen.addEventListener("click", run);
    if (hasInput) {
      inp.addEventListener("input", () => { runSoon(); if (!I.private) api.remember(inp.value); });
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Tab" && !e.shiftKey && I.tabs !== false && !e.ctrlKey && !e.metaKey) {
          e.preventDefault(); const s = inp.selectionStart, en = inp.selectionEnd;
          inp.value = inp.value.slice(0, s) + "  " + inp.value.slice(en); inp.selectionStart = inp.selectionEnd = s + 2; runSoon();
        }
      });
      if (I.drop) ui.droppable(u.$("[data-in-pane]", body), (f) => ui.readFile(f, I.drop, (v) => { inp.value = v; run(); if (!I.private) api.remember(v); u.toast("Loaded " + f.name); }));
    }
    const swap = u.$("[data-swap]", body);
    if (swap) swap.addEventListener("click", () => {
      const v = primary(); if (!v) { u.toast("Nothing to swap yet"); return; }
      const op = ops.find((x) => x.id === T.swap);
      const cur = op.choices.findIndex(([v2]) => String(v2) === String(o[op.id]));
      o[op.id] = op.choices[(cur + 1) % op.choices.length][0];
      inp.value = v; syncControls(); saveOpts(); run(); if (!I.private) api.remember(v);
    });

    function set(v) {
      if (v && typeof v === "object") {
        if (v.opts) Object.keys(v.opts).forEach((k) => { if (k in o) o[k] = v.opts[k]; });
        syncControls(); saveOpts();
        if (hasInput) inp.value = v.input != null ? v.input : "";
      } else if (hasInput) inp.value = v == null ? "" : String(v);
      run();
    }
    return {
      run, set,
      copy: primary,
      get: () => (hasInput ? inp.value : ""),
      focus: () => (hasInput ? inp.focus() : gen && gen.focus()),
      clear: () => set(""),
      hasInput
    };
  };

  /* Small helpers for custom tools */
  ui.pane = (title, extra) => `<div class="pane"><div class="pane-head"><h2>${u.esc(title)}</h2>${extra || ""}</div>`;
})();
