/* Conventional commit message builder with checks */
(function () {
  const u = DP.u, $ = u.$;
  const TYPES = [["feat", "A new feature"], ["fix", "A bug fix"], ["docs", "Documentation only"], ["style", "Formatting, no code change"], ["refactor", "Code change that is not a fix or feature"], ["perf", "Faster or lighter"], ["test", "Adding or fixing tests"], ["build", "Build system or dependencies"], ["ci", "CI configuration"], ["chore", "Other housekeeping"], ["revert", "Undo an earlier commit"]];
  const PAST = /^(added|fixed|updated|changed|removed|created|improved|refactored|implemented|deleted|renamed|moved)\b/i;
  DP.register({
    id: "commit", cat: "generate", icon: "commit", name: "Commit Message", short: "commit messages",
    desc: "Write clear Conventional Commit messages with type, scope, breaking changes and issue links, checked as you type.",
    keywords: "commit message conventional commits git changelog semantic release feat fix",
    explain: "<p>Conventional Commits is a simple format like <code>feat(auth): add Google login</code>. Tools such as semantic release and changelog generators read it to decide the next version number and write release notes.</p><p>Fill in the fields and copy either the message or a ready <code>git commit</code> command. The checks follow the common rules: subject under 72 characters, written as a command (<b>add</b>, not <b>added</b>), and no full stop at the end.</p>",
    example: null,
    mount(body) {
      const o = Object.assign({ type: "feat", scope: "checkout", subject: "add UPI payment option", body: "Customers can now pay with any UPI app. The QR code refreshes every 5 minutes.", breaking: false, bdesc: "", refs: "#482" }, u.store.get("opt.commit", {}));
      body.innerHTML = `
        <div class="panes two">
          <div class="pane"><div class="form-grid">
            <label for="cmT">Type<select class="input" id="cmT">${TYPES.map(([t, d]) => `<option value="${t}"${o.type === t ? " selected" : ""}>${t}: ${d}</option>`).join("")}</select></label>
            <label for="cmS">Scope, optional<input class="input mono" id="cmS" value="${u.attr(o.scope)}" placeholder="api, auth, ui"></label>
          </div><div class="form-grid" style="padding-top:0">
            <label for="cmSub" style="grid-column:1/-1">Subject<input class="input" id="cmSub" value="${u.attr(o.subject)}" placeholder="add dark mode toggle"></label>
            <label for="cmB" style="grid-column:1/-1">Body, why you made the change<textarea class="input" id="cmB" rows="4" style="height:auto;padding:8px 11px">${u.esc(o.body)}</textarea></label>
            <label class="check" for="cmBr"><input type="checkbox" id="cmBr"${o.breaking ? " checked" : ""}> Breaking change</label>
            <label for="cmBd">What breaks<input class="input" id="cmBd" value="${u.attr(o.bdesc)}" placeholder="The /v1/orders endpoint is removed"></label>
            <label for="cmR">Issues<input class="input mono" id="cmR" value="${u.attr(o.refs)}" placeholder="#123, PROJ-45"></label>
          </div></div>
          <div class="pane"><div class="pane-head"><h2>Message</h2><span class="grow"></span><span data-c></span></div><pre class="code-out short" data-out tabindex="0"></pre><div data-checks></div><div data-rows></div></div>
        </div>`;
      let msg = "";
      $("[data-c]", body).appendChild(u.copyBtn(() => msg, "Copy message"));
      function run() {
        Object.assign(o, { type: $("#cmT", body).value, scope: $("#cmS", body).value.trim(), subject: $("#cmSub", body).value.trim(), body: $("#cmB", body).value.trim(), breaking: $("#cmBr", body).checked, bdesc: $("#cmBd", body).value.trim(), refs: $("#cmR", body).value.trim() });
        u.store.set("opt.commit", o);
        const head = `${o.type}${o.scope ? `(${o.scope})` : ""}${o.breaking ? "!" : ""}: ${o.subject}`;
        const foot = [o.breaking && o.bdesc ? `BREAKING CHANGE: ${o.bdesc}` : "", o.refs ? `Refs: ${o.refs}` : ""].filter(Boolean).join("\n");
        msg = [head, o.body, foot].filter(Boolean).join("\n\n");
        $("[data-out]", body).textContent = msg;
        const c = [];
        if (!o.subject) c.push(["bad", "Add a subject."]);
        if (head.length > 72) c.push(["warn", `The first line is ${head.length} characters. Keep it under 72 so it fits in git log and GitHub.`]);
        if (PAST.test(o.subject)) c.push(["warn", "Write the subject as a command, like add or fix, not added or fixed."]);
        if (/\.$/.test(o.subject)) c.push(["warn", "Drop the full stop at the end of the subject."]);
        if (/^[A-Z]/.test(o.subject)) c.push(["info", "Most projects start the subject with a lowercase letter."]);
        if (o.breaking && !o.bdesc) c.push(["warn", "Describe what breaks, so people know how to upgrade."]);
        if (!c.length) c.push(["ok", "Looks good. " + (o.breaking ? "This will bump the major version." : o.type === "feat" ? "This will bump the minor version." : o.type === "fix" ? "This will bump the patch version." : "This will not change the version.")]);
        $("[data-checks]", body).innerHTML = c.map(([t, m]) => DP.ui.msg({ t, text: m })).join("");
        const args = [head, o.body, foot].filter(Boolean).map((p) => `-m "${p.replace(/(["\\$`])/g, "\\$1")}"`).join(" ");
        const rows = $("[data-rows]", body); rows.innerHTML = ""; rows.appendChild(DP.ui.rows([{ k: "Git command", v: `git commit ${args}` }]));
      }
      u.$$("input, select, textarea", body).forEach((x) => x.addEventListener("input", run));
      run();
      return { run, copy: () => msg, get: () => "", set: () => run(), focus: () => $("#cmSub", body).focus(), clear: () => { $("#cmSub", body).value = ""; $("#cmB", body).value = ""; run(); } };
    }
  });
})();
