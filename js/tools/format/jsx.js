/* HTML to JSX for React: className, htmlFor, style objects, self closing tags */
(function () {
  const u = DP.u;
  const SAMPLE = `<div class="card" style="padding: 16px; border-radius: 12px; background-color: #fff">
  <!-- Profile header -->
  <img src="/avatar.png" alt="Priya" class="avatar" width="48">
  <label for="email" class="label">Email</label>
  <input type="email" id="email" tabindex="1" readonly placeholder="you@acme.dev">
  <button class="btn primary" onclick="save()" disabled>Save {draft}</button>
  <svg viewBox="0 0 24 24" stroke-width="2" fill-rule="evenodd"><path d="M5 12h14"/></svg>
</div>`;
  const VOID = new Set("area base br col embed hr img input link meta param source track wbr".split(" "));
  const MAP = { class: "className", for: "htmlFor", tabindex: "tabIndex", readonly: "readOnly", maxlength: "maxLength", minlength: "minLength", colspan: "colSpan", rowspan: "rowSpan", autocomplete: "autoComplete", autofocus: "autoFocus", contenteditable: "contentEditable", crossorigin: "crossOrigin", enctype: "encType", srcset: "srcSet", frameborder: "frameBorder", allowfullscreen: "allowFullScreen", novalidate: "noValidate", spellcheck: "spellCheck", cellpadding: "cellPadding", cellspacing: "cellSpacing", accesskey: "accessKey", datetime: "dateTime", formaction: "formAction", inputmode: "inputMode", playsinline: "playsInline", usemap: "useMap", charset: "charSet", "http-equiv": "httpEquiv", "accept-charset": "acceptCharset" };
  const EVENTS = { onclick: "onClick", onchange: "onChange", onsubmit: "onSubmit", oninput: "onInput", onkeydown: "onKeyDown", onkeyup: "onKeyUp", onkeypress: "onKeyPress", onmouseover: "onMouseOver", onmouseout: "onMouseOut", onmouseenter: "onMouseEnter", onmouseleave: "onMouseLeave", onmousedown: "onMouseDown", onmouseup: "onMouseUp", onfocus: "onFocus", onblur: "onBlur", onload: "onLoad", onerror: "onError", ondblclick: "onDoubleClick", onscroll: "onScroll" };
  const BOOL = new Set("disabled checked readonly required multiple selected autofocus hidden novalidate allowfullscreen autoplay controls loop muted open playsinline".split(" "));
  const camel = (s) => s.replace(/-([a-z])/g, (m, c) => c.toUpperCase());
  const styleObj = (css) => {
    const parts = css.split(";").map((p) => p.trim()).filter(Boolean).map((p) => { const i = p.indexOf(":"); const k = p.slice(0, i).trim(), v = p.slice(i + 1).trim(); const key = k.startsWith("--") ? JSON.stringify(k) : camel(k.replace(/^-ms-/, "ms-")); return `${key}: ${/^-?\d+(\.\d+)?$/.test(v) ? v : JSON.stringify(v)}`; });
    return `{{ ${parts.join(", ")} }}`;
  };
  const text = (s) => s.replace(/[{}]/g, (c) => `{'${c}'}`).replace(/</g, "&lt;");

  function conv(node, depth, ind) {
    const pad = ind.repeat(depth);
    if (node.nodeType === 3) { const t = node.nodeValue.replace(/\s+/g, " ").trim(); return t ? pad + text(t) : ""; }
    if (node.nodeType === 8) return `${pad}{/* ${node.nodeValue.trim()} */}`;
    if (node.nodeType !== 1) return "";
    const tag = node.localName === node.nodeName.toLowerCase() ? node.localName : node.nodeName;
    const attrs = Array.from(node.attributes).map((a) => {
      let name = a.name.toLowerCase(), v = a.value;
      if (name.startsWith("data-dp-on")) name = name.slice(8); // renamed before parsing, see run()
      if (name === "style") return `style=${styleObj(v)}`;
      if (EVENTS[name]) return `${EVENTS[name]}={() => { ${v.trim().replace(/;$/, "")} }}`;
      if (BOOL.has(name) && (v === "" || v === name)) return MAP[name] || camel(name);
      const jsx = MAP[name] || (/^(data|aria)-/.test(name) ? name : name.includes("-") || name.includes(":") ? camel(name.replace(":", "-")) : a.name);
      return `${jsx}=${JSON.stringify(v)}`;
    });
    const open = `<${tag}${attrs.length ? " " + attrs.join(" ") : ""}`;
    const kids = Array.from((tag === "template" ? node.content : node).childNodes).map((k) => conv(k, depth + 1, ind)).filter(Boolean);
    if (!kids.length || VOID.has(tag)) return `${pad}${open} />`;
    if (kids.length === 1 && !kids[0].includes("\n") && kids[0].trim().length < 60 && node.childNodes.length === 1 && node.firstChild.nodeType === 3) return `${pad}${open}>${kids[0].trim()}</${tag}>`;
    return `${pad}${open}>\n${kids.join("\n")}\n${pad}</${tag}>`;
  }

  DP.register({
    id: "html-jsx", cat: "format", icon: "jsx", name: "HTML → JSX", short: "JSX conversion",
    desc: "Convert HTML snippets into JSX for React, with className, style objects and self closing tags.",
    keywords: "html jsx react convert classname component tsx",
    explain: "<p>React uses JSX, which looks like HTML but has different rules. <code>class</code> becomes <code>className</code>, <code>for</code> becomes <code>htmlFor</code>, inline styles become objects, and tags like <code>&lt;img&gt;</code> must close themselves.</p><p>Paste HTML from a template, a design tool or an old page and get JSX you can drop into a component.</p>",
    example: { input: SAMPLE },
    detect(s) { return /^<(div|section|span|p|a|ul|li|button|form|input|img|nav|header|footer|main|table|label|svg|h[1-6])[\s>]/i.test(s) && /class=|style=|for=/.test(s) ? { score: 62, why: "Looks like HTML", sub: "Convert it to JSX for React" } : null; },
    transform: {
      input: { label: "HTML", placeholder: "Paste HTML", drop: "text" },
      outputLabel: "JSX",
      options: [
        { id: "indent", type: "select", label: "Indent", choices: [["2", "2 spaces"], ["4", "4 spaces"]], value: "2" },
        { id: "wrap", type: "check", label: "Wrap in a component", value: false },
        { id: "comp", type: "text", label: "Name", value: "Card", placeholder: "Component" }
      ],
      run(src, o) {
        // Event attributes (onclick and friends) are renamed before parsing, so the browser never treats
        // them as live handlers; conv() turns them back into onClick and so on.
        const safe = src.trim().replace(/<[a-z][^>]*>/gi, (tag) => tag.replace(/(\s)on([a-z]+)(\s*=)/gi, "$1data-dp-on$2$3"));
        const tpl = document.createElement("template");
        tpl.innerHTML = safe;
        const ind = " ".repeat(+o.indent);
        const roots = Array.from(tpl.content.childNodes).filter((n) => !(n.nodeType === 3 && !n.nodeValue.trim()));
        const base = o.wrap ? 2 : 0;
        let body = roots.map((n) => conv(n, roots.length > 1 ? base + 1 : base, ind)).filter(Boolean).join("\n");
        if (roots.length > 1) body = `${ind.repeat(base)}<>\n${body}\n${ind.repeat(base)}</>`;
        const name = u.words(o.comp || "Component").map(u.cap).join("") || "Component";
        const out = o.wrap ? `export default function ${name}() {\n${ind}return (\n${body}\n${ind});\n}\n` : body;
        const notes = [];
        if (/on\w+=/.test(src)) notes.push("inline event handlers became arrow functions, so check them");
        if (/<script/i.test(src)) notes.push("script tags do not run in JSX");
        return { out, meta: roots.length + (roots.length === 1 ? " root element" : " root elements"), msg: notes.length ? { t: "warn", text: "Converted. Note: " + notes.join("; ") + "." } : { t: "ok", text: "Converted to JSX." } };
      }
    }
  });
})();
