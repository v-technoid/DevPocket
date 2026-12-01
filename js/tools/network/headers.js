/* HTTP headers inspector: explains each header and audits security headers and cookies */
(function () {
  const u = DP.u;
  const SAMPLE = `HTTP/2 200
content-type: application/json; charset=utf-8
cache-control: public, max-age=300, stale-while-revalidate=60
content-encoding: br
etag: W/"4f2a-91bc"
strict-transport-security: max-age=31536000; includeSubDomains
x-content-type-options: nosniff
access-control-allow-origin: *
set-cookie: session=abc123; Path=/; HttpOnly
set-cookie: theme=dark; Path=/; Secure; SameSite=Lax
server: nginx/1.25.3
x-powered-by: Express
x-request-id: 7f3c2a91-e1b0-4d77-9c2a-11aa22bb33cc`;
  const H = {
    "content-type": "What kind of data the body holds, and its character set.", "content-length": "Size of the body in bytes.", "content-encoding": "How the body was compressed: gzip, br (Brotli) or zstd.",
    "cache-control": "Who may cache the response and for how long. max-age is in seconds.", etag: "A version tag. The browser sends it back with If-None-Match to get a 304 if nothing changed.", "last-modified": "When the resource last changed, used for conditional requests.", expires: "Old style cache expiry date. cache-control max-age wins when both are set.", vary: "Which request headers change the response, so caches keep separate copies.", age: "Seconds the response has been sitting in a cache.",
    "strict-transport-security": "HSTS. Tells browsers to use only HTTPS for this site for max-age seconds.", "content-security-policy": "Limits where scripts, styles and frames may load from. Strong protection against XSS.", "x-content-type-options": "nosniff stops browsers guessing file types, which blocks some attacks.", "x-frame-options": "Stops other sites putting this page in an iframe, which prevents clickjacking.", "referrer-policy": "How much of this URL is sent to other sites in the Referer header.", "permissions-policy": "Turns browser features like camera, microphone and location on or off.", "cross-origin-opener-policy": "Isolates this window from pop ups and openers from other sites.", "cross-origin-resource-policy": "Who may load this resource from another site.", "cross-origin-embedder-policy": "Requires every embedded resource to opt in. Needed for SharedArrayBuffer.",
    "access-control-allow-origin": "CORS. Which other sites may read this response with JavaScript.", "access-control-allow-methods": "CORS. Which methods other sites may use.", "access-control-allow-headers": "CORS. Which request headers other sites may send.", "access-control-allow-credentials": "CORS. Whether cookies may be sent with cross site requests.", "access-control-max-age": "CORS. How long the browser may cache the preflight answer.",
    "set-cookie": "Saves a cookie in the browser.", cookie: "Cookies the browser sends back.", authorization: "Credentials, like Bearer tokens or Basic auth.", "user-agent": "Which browser or client made the request.", accept: "Which formats the client wants back.", "accept-encoding": "Which compression the client understands.", "accept-language": "The user's preferred languages.", host: "Which site the request is for.", origin: "Which site a cross site request came from.", referer: "The page the request came from.", "if-none-match": "Asks for the body only if the ETag changed.", "if-modified-since": "Asks for the body only if it changed after this date.",
    location: "Where to go next, used with 3xx redirects and 201 Created.", "retry-after": "How long to wait before trying again, with 429 and 503.", server: "The web server software. Often hidden to give attackers less information.", "x-powered-by": "The framework behind the site. Usually better removed.", "x-request-id": "A unique ID for this request, useful when searching logs.", "x-forwarded-for": "The original client IP, added by proxies.", "x-forwarded-proto": "Whether the original request used http or https.", connection: "Whether to keep the TCP connection open.", "transfer-encoding": "chunked means the body arrives in pieces with no fixed length.", date: "When the server sent the response.", via: "Proxies the message passed through.", "alt-svc": "Other protocols the server supports, like HTTP/3.", link: "Related resources, like preload hints.", "content-disposition": "Whether to show the body or download it, and the file name.", "www-authenticate": "How to authenticate, sent with 401."
  };
  const SEC = [["strict-transport-security", "HSTS", "Forces HTTPS on return visits"], ["content-security-policy", "Content Security Policy", "Blocks injected scripts"], ["x-content-type-options", "X-Content-Type-Options", "Stops MIME sniffing"], ["x-frame-options|content-security-policy:frame-ancestors", "Clickjacking protection", "X-Frame-Options or frame-ancestors"], ["referrer-policy", "Referrer-Policy", "Limits leaked URLs"], ["permissions-policy", "Permissions-Policy", "Turns off unused browser features"]];
  DP.register({
    id: "http-headers", cat: "network", icon: "headers", name: "HTTP Headers", short: "HTTP headers",
    desc: "Paste raw request or response headers to get each one explained, a security header check, and a cookie audit.",
    keywords: "http headers inspect security cors cache cookie hsts csp response request",
    explain: "<p>Headers decide caching, compression, CORS, cookies and a lot of security. Copy them from your browser's network tab (right click a request, then copy response headers) or from <code>curl -I</code>.</p><p>Every known header is explained in plain words. The security check grades the six headers most scanners look for, and each cookie is checked for <b>Secure</b>, <b>HttpOnly</b> and <b>SameSite</b>.</p>",
    example: SAMPLE,
    detect(s) { const l = s.split("\n"); const known = l.filter((x) => { const m = /^([A-Za-z][\w-]*):\s/.exec(x); return m && H[m[1].toLowerCase()]; }).length; return (/^HTTP\/[\d.]+\s\d{3}/.test(l[0]) || known >= 2) && l.length >= 2 ? { score: 76, why: "HTTP headers", sub: "Explain them and check security" } : null; },
    transform: {
      input: { label: "Raw headers", placeholder: "content-type: application/json\ncache-control: no-store", drop: "text" },
      outputLabel: "Headers",
      run(src) {
        const lines = src.replace(/\r/g, "").split("\n").map((l) => l.trim()).filter(Boolean);
        const status = /^HTTP\/[\d.]+\s+(\d{3})/i.exec(lines[0] || "");
        const hs = lines.map((l) => { const i = l.indexOf(":"); return i > 0 ? [l.slice(0, i).trim().toLowerCase(), l.slice(i + 1).trim()] : null; }).filter(Boolean);
        const has = (k) => hs.some(([n, v]) => k.split("|").some((x) => { const [hn, part] = x.split(":"); return n === hn && (!part || v.includes(part)); }));
        const sec = SEC.map(([k, name, why]) => [has(k), name, why]);
        const score = sec.filter((x) => x[0]).length;
        const cookies = hs.filter(([n]) => n === "set-cookie").map(([, v]) => { const name = v.split("=")[0], low = v.toLowerCase(); return { name, secure: /;\s*secure/.test(low), http: /;\s*httponly/.test(low), same: (/;\s*samesite=(\w+)/.exec(low) || [])[1] }; });
        const warn = [];
        if (hs.some(([n, v]) => n === "access-control-allow-origin" && v === "*") && has("access-control-allow-credentials")) warn.push(["bad", "CORS allows any origin together with credentials. Browsers block this, and it suggests a misconfiguration."]);
        else if (hs.some(([n, v]) => n === "access-control-allow-origin" && v === "*")) warn.push(["info", "CORS allows every site to read this response. Fine for public data, not for anything personal."]);
        if (hs.some(([n]) => n === "x-powered-by")) warn.push(["warn", "X-Powered-By reveals your framework. Remove it, for example with app.disable(\"x-powered-by\") in Express."]);
        if (hs.some(([n, v]) => n === "server" && /\d/.test(v))) warn.push(["warn", "The Server header shows an exact version. Hide the version so attackers cannot match it to known bugs."]);
        return {
          meta: `${hs.length} headers${status ? " · status " + status[1] : ""}`,
          rows: hs.map(([n, v]) => ({ k: n, v, sub: H[n] || (/^x-/.test(n) ? "A custom header added by this app or a proxy." : "") })),
          html: `<h3 class="sub-h">${DP.icon("shield")}Security headers · ${score} of ${SEC.length}</h3><div class="sec-grid">${sec.map(([ok, name, why]) => `<div class="ct-check ${ok ? "pass" : "fail"}">${DP.icon(ok ? "check" : "x")}<span>${name}</span><span class="dim">${why}</span></div>`).join("")}</div>` +
            (cookies.length ? `<h3 class="sub-h">${DP.icon("lock")}Cookies</h3><div class="table-wrap"><table class="t"><thead><tr><th>Cookie</th><th>Secure</th><th>HttpOnly</th><th>SameSite</th></tr></thead><tbody>${cookies.map((c) => `<tr><td>${u.esc(c.name)}</td><td>${c.secure ? '<span class="pill ok sm">yes</span>' : '<span class="pill bad sm">missing</span>'}</td><td>${c.http ? '<span class="pill ok sm">yes</span>' : '<span class="pill warn sm">missing</span>'}</td><td>${c.same ? `<span class="pill ${c.same === "none" && !c.secure ? "bad" : "ok"} sm">${u.esc(c.same)}</span>` : '<span class="pill warn sm">not set, Lax by default</span>'}</td></tr>`).join("")}</tbody></table></div>` : "") +
            (warn.length ? `<div class="stack-msgs" style="margin-top:12px">${warn.map(([t, m]) => DP.ui.msg({ t, text: m })).join("")}</div>` : ""),
          copy: hs.map(([n, v]) => `${n}: ${v}`).join("\n")
        };
      }
    }
  });
})();
