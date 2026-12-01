/* Content Security Policy builder with warnings and server snippets */
(function () {
  const u = DP.u;
  const D = [["default", "default-src", "'self'"], ["script", "script-src", "'self'"], ["style", "style-src", "'self' 'unsafe-inline'"], ["img", "img-src", "'self' data: https:"], ["font", "font-src", "'self'"], ["connect", "connect-src", "'self' https://api.acme.dev"], ["frame", "frame-src", "'none'"], ["frameAnc", "frame-ancestors", "'none'"], ["form", "form-action", "'self'"], ["base", "base-uri", "'self'"], ["object", "object-src", "'none'"]];
  DP.register({
    id: "csp", cat: "security", icon: "csp", name: "CSP Builder", short: "Content Security Policy",
    desc: "Build a Content Security Policy header, get warnings about risky sources, and copy Nginx, Apache or meta tag versions.",
    keywords: "csp content security policy header xss nginx apache meta script-src",
    explain: "<p>A Content Security Policy tells the browser which sources a page may load scripts, styles, images and frames from. It is one of the strongest defences against cross site scripting (XSS): even if an attacker injects a script tag, the browser refuses to run it.</p><p>Start strict with <code>'self'</code> and add only the domains you need. Try it first with <b>Report only</b>, which logs problems without blocking anything.</p>",
    example: null,
    transform: {
      input: false, outputLabel: "Header",
      options: D.map(([id, label, value]) => ({ id, type: "text", label, value, mono: true, wide: true })).concat([
        { id: "upgrade", type: "check", label: "upgrade-insecure-requests", value: true },
        { id: "report", type: "check", label: "Report only (test mode)", value: false }
      ]),
      run(_, o) {
        const parts = D.filter(([id]) => o[id] && o[id].trim()).map(([id, name]) => `${name} ${o[id].trim().replace(/\s+/g, " ")}`);
        if (o.upgrade) parts.push("upgrade-insecure-requests");
        const policy = parts.join("; ");
        const hdr = o.report ? "Content-Security-Policy-Report-Only" : "Content-Security-Policy";
        const warn = [];
        const val = (id) => (o[id] || o.default || "");
        if (/'unsafe-inline'/.test(val("script"))) warn.push(["bad", "script-src allows 'unsafe-inline'. This removes most of the XSS protection. Use nonces or hashes instead."]);
        if (/'unsafe-eval'/.test(val("script"))) warn.push(["warn", "script-src allows 'unsafe-eval', so strings can run as code."]);
        if (/(^|\s)(\*|https:|http:)(\s|$)/.test(val("script"))) warn.push(["bad", "script-src allows scripts from any site. Name the exact domains."]);
        if (/(^|\s)http:/.test(policy)) warn.push(["warn", "Some sources use http. They can be changed in transit."]);
        if (!o.object || !/'none'/.test(o.object)) warn.push(["warn", "Set object-src 'none' unless you really use plugins like Flash."]);
        if (!o.base) warn.push(["warn", "Without base-uri, an injected base tag can redirect relative script URLs."]);
        if (!o.frameAnc) warn.push(["info", "frame-ancestors controls who can put your page in an iframe. 'none' stops clickjacking."]);
        if (!warn.length) warn.push(["ok", "No risky sources found."]);
        return {
          out: `${hdr}: ${policy}`, copy: policy,
          rows: [{ k: "Nginx", v: `add_header ${hdr} "${policy}" always;` }, { k: "Apache", v: `Header always set ${hdr} "${policy}"` }, { k: "Express (helmet)", v: `res.setHeader("${hdr}", "${policy}");` }, o.report ? null : { k: "HTML meta tag", v: `<meta http-equiv="Content-Security-Policy" content="${policy.replace(/;\s*frame-ancestors[^;]*/, "")}">`, sub: "frame-ancestors does not work in a meta tag, so it is left out" }],
          html: `<h3 class="sub-h">${DP.icon("csp")}Review</h3><div class="stack-msgs">${warn.map(([t, m]) => DP.ui.msg({ t, text: m })).join("")}</div>`,
          meta: parts.length + " directives"
        };
      }
    }
  });
})();
