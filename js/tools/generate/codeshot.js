/* Code screenshot: render code to a polished PNG with a window frame */
(function () {
  const u = DP.u, $ = u.$;
  const SAMPLE = `// Debounce: wait until typing stops\nexport function debounce(fn, ms = 300) {\n  let timer;\n  return (...args) => {\n    clearTimeout(timer);\n    timer = setTimeout(() => fn(...args), ms);\n  };\n}\n\nconst search = debounce((q) => fetchResults(q), 250);`;
  const THEMES = {
    ember: { bg1: "#C2410C", bg2: "#6E46D9", win: "#141820", text: "#E6EAF0", kw: "#FF9D5C", str: "#7FD8A6", num: "#DDA8F5", com: "#6B7585", fn: "#8FB0FF" },
    ocean: { bg1: "#0E8C7F", bg2: "#2F6FEB", win: "#0F1B2B", text: "#E3EDF7", kw: "#7FDBFF", str: "#FFD580", num: "#FF9EC4", com: "#5D7189", fn: "#9EE6A0" },
    paper: { bg1: "#E9E4DA", bg2: "#CFD8E3", win: "#FFFFFF", text: "#1F2933", kw: "#B42318", str: "#18794E", num: "#8E3BAA", com: "#8A93A3", fn: "#2F5BD3" },
    mono: { bg1: "#1B1F27", bg2: "#3A4452", win: "#0D1015", text: "#E6EAF0", kw: "#FFFFFF", str: "#C9CED8", num: "#C9CED8", com: "#6B7585", fn: "#FFFFFF" }
  };
  const KW = /^(const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|class|extends|import|export|from|default|async|await|try|catch|finally|throw|typeof|instanceof|in|of|def|self|None|True|False|null|true|false|undefined|public|private|static|void|int|string|func|package|struct|interface|type|fn|pub|impl|use|mut|match|elif|lambda|yield|with|as|select|where|and|or|not)$/;
  function tokens(line) {
    const out = []; const re = /(\/\/.*$|#.*$|\/\*.*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)(?=\s*\()|([A-Za-z_$][\w$]*)|(\s+)|(.)/g; let m;
    while ((m = re.exec(line))) {
      if (m[1]) out.push([m[1], "com"]); else if (m[2]) out.push([m[2], "str"]); else if (m[3]) out.push([m[3], "num"]);
      else if (m[4]) out.push([m[4], KW.test(m[4]) ? "kw" : "fn"]); else if (m[5]) out.push([m[5], KW.test(m[5]) ? "kw" : "text"]); else out.push([m[0], "text"]);
    }
    return out;
  }
  DP.register({
    id: "code-screenshot", cat: "generate", icon: "codeshot", name: "Code Screenshot", short: "code images",
    desc: "Turn a snippet into a polished image with syntax colours and a window frame, for blogs, slides and LinkedIn.",
    keywords: "code screenshot image carbon snippet png share social blog slides",
    explain: "<p>Code pasted into slides, social posts or docs loses its colours and formatting. A rendered image keeps it readable everywhere.</p><p>Paste a snippet, pick a theme, and right click or long press the preview to save it. When DevPocket runs from your own folder, a download button appears too. The colouring is a simple general purpose one that works for most C style languages and Python.</p>",
    example: SAMPLE,
    mount(body, api) {
      const o = Object.assign({ theme: "ember", title: "debounce.js", size: 16, pad: 48, frame: true, lines: false }, u.store.get("opt.code-screenshot", {}));
      const sandboxed = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
      body.innerHTML = `
        <div class="toolbar">
          <div class="seg" role="group" aria-label="Theme" data-th>${Object.keys(THEMES).map((k) => `<button type="button" data-v="${k}" aria-pressed="${o.theme === k}">${u.cap(k)}</button>`).join("")}</div>
          <label class="field" for="csT">Title <input type="text" id="csT" value="${u.attr(o.title)}"></label>
          <label class="field range" for="csS">Font <input type="range" id="csS" min="12" max="24" value="${o.size}"><output class="mono" data-sv>${o.size}px</output></label>
          <label class="field range" for="csP">Padding <input type="range" id="csP" min="16" max="96" value="${o.pad}"><output class="mono" data-pv>${o.pad}</output></label>
          <label class="check"><input type="checkbox" id="csF"${o.frame ? " checked" : ""}> Window frame</label>
          <label class="check"><input type="checkbox" id="csL"${o.lines ? " checked" : ""}> Line numbers</label>
        </div>
        <div class="panes two">
          <div class="pane"><div class="pane-head"><h2>Code</h2></div><textarea class="code mid" id="csIn" spellcheck="false"></textarea></div>
          <div class="pane"><div class="pane-head"><h2>Image</h2><span class="meta" data-meta></span><span class="grow"></span><span data-dl></span></div><div class="checker-stage" data-stage></div></div>
        </div>`;
      let uri = "";
      const inp = $("#csIn", body);
      function run() {
        Object.assign(o, { title: $("#csT", body).value, size: +$("#csS", body).value, pad: +$("#csP", body).value, frame: $("#csF", body).checked, lines: $("#csL", body).checked });
        u.store.set("opt.code-screenshot", o);
        $("[data-sv]", body).textContent = o.size + "px"; $("[data-pv]", body).textContent = o.pad;
        const T = THEMES[o.theme], lines = (inp.value || " ").replace(/\t/g, "  ").split("\n").slice(0, 80), scale = 2;
        const c = document.createElement("canvas"), x = c.getContext("2d");
        const font = `${o.size}px "JetBrains Mono Variable", ui-monospace, Menlo, monospace`; x.font = font;
        const lh = Math.round(o.size * 1.6), gut = o.lines ? x.measureText(String(lines.length)).width + o.size * 1.4 : 0;
        const textW = Math.max(240, ...lines.map((l) => x.measureText(l).width)) + gut, head = o.frame ? 44 : 0, inner = 28;
        const W = Math.ceil(textW + inner * 2 + o.pad * 2), H = Math.ceil(lines.length * lh + inner * 2 + head + o.pad * 2);
        c.width = W * scale; c.height = H * scale; x.scale(scale, scale);
        const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, T.bg1); g.addColorStop(1, T.bg2); x.fillStyle = g; x.fillRect(0, 0, W, H);
        const wx = o.pad, wy = o.pad, ww = W - o.pad * 2, wh = H - o.pad * 2;
        x.save(); x.shadowColor = "rgba(0,0,0,.35)"; x.shadowBlur = 40; x.shadowOffsetY = 16; x.fillStyle = T.win; x.beginPath(); x.roundRect ? x.roundRect(wx, wy, ww, wh, 14) : x.rect(wx, wy, ww, wh); x.fill(); x.restore();
        if (o.frame) { ["#FF5F57", "#FEBC2E", "#28C840"].forEach((col, i) => { x.fillStyle = col; x.beginPath(); x.arc(wx + 22 + i * 20, wy + 22, 6, 0, 7); x.fill(); }); x.fillStyle = T.com; x.font = `500 13px "IBM Plex Sans", system-ui, sans-serif`; x.textAlign = "center"; x.fillText(o.title, wx + ww / 2, wy + 26); x.textAlign = "left"; }
        x.font = font; x.textBaseline = "middle";
        lines.forEach((line, i) => {
          const y = wy + head + inner + i * lh + lh / 2; let cx = wx + inner + gut;
          if (o.lines) { x.fillStyle = T.com; x.textAlign = "right"; x.fillText(String(i + 1), wx + inner + gut - o.size * 0.9, y); x.textAlign = "left"; }
          tokens(line).forEach(([t, k]) => { x.fillStyle = T[k] || T.text; x.fillText(t, cx, y); cx += x.measureText(t).width; });
        });
        uri = c.toDataURL("image/png");
        $("[data-stage]", body).innerHTML = `<img src="${uri}" alt="Rendered image of the code" style="max-width:100%">`;
        $("[data-meta]", body).textContent = `${W * scale} × ${H * scale} px`;
        $("[data-dl]", body).innerHTML = sandboxed ? "" : `<a class="btn sm" href="${uri}" download="${(o.title || "code").replace(/[^\w.-]+/g, "-")}.png">${DP.icon("download")}PNG</a>`;
      }
      u.$$("[data-th] button", body).forEach((b) => b.addEventListener("click", () => { o.theme = b.dataset.v; u.$$("[data-th] button", body).forEach((x) => x.setAttribute("aria-pressed", x === b)); run(); }));
      u.$$("#csT, #csS, #csP, #csF, #csL", body).forEach((x) => x.addEventListener("input", run));
      const later = u.debounce(run, 150);
      inp.addEventListener("input", () => { later(); api.remember(inp.value); });
      return { run, copy: () => uri, get: () => inp.value, set: (v) => { inp.value = v == null ? "" : String(v); run(); }, focus: () => inp.focus(), clear: () => { inp.value = ""; run(); } };
    }
  });
})();
