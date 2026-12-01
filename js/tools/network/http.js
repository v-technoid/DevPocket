/* HTTP status codes with plain explanations and what to check */
(function () {
  const u = DP.u, $ = u.$;
  const C = [
    [100, "Continue", "The server got the request headers and the client can send the body.", "Seen with large uploads that send Expect: 100-continue."],
    [101, "Switching Protocols", "The server agreed to change protocol, usually to WebSocket.", "Normal when a WebSocket connects."],
    [103, "Early Hints", "The server sends hints, like files to preload, before the real response.", ""],
    [200, "OK", "The request worked and the response has the result.", ""],
    [201, "Created", "A new resource was created, often after a POST.", "Look at the Location header for the new item's URL."],
    [202, "Accepted", "The request was accepted but the work is not done yet.", "Common for background jobs. Poll a status URL."],
    [204, "No Content", "It worked and there is nothing to send back.", "Normal after DELETE or a save. Do not try to parse a body."],
    [206, "Partial Content", "Only part of the file was sent, as asked by a Range header.", "Used for video streaming and resumable downloads."],
    [301, "Moved Permanently", "The resource has a new permanent URL.", "Browsers and search engines remember this, so use it carefully."],
    [302, "Found", "Temporary redirect to another URL.", "Many clients change POST to GET when following it."],
    [303, "See Other", "Go and GET a different URL, often after a form POST.", ""],
    [304, "Not Modified", "The cached copy is still fresh, so no body is sent.", "Normal with ETag or If-Modified-Since caching."],
    [307, "Temporary Redirect", "Temporary redirect that keeps the method and body.", "Use instead of 302 when POST must stay POST."],
    [308, "Permanent Redirect", "Permanent redirect that keeps the method and body.", ""],
    [400, "Bad Request", "The server could not understand the request.", "Check JSON syntax, required fields and the Content-Type header."],
    [401, "Unauthorized", "You are not signed in, or the token is missing or expired.", "Check the Authorization header. Decode the JWT to see if it expired."],
    [402, "Payment Required", "Reserved, but some APIs use it when a plan or quota runs out.", ""],
    [403, "Forbidden", "You are signed in but not allowed to do this.", "Check roles and scopes. Logging in again will not help."],
    [404, "Not Found", "Nothing exists at this URL.", "Check the path, the ID and the API version. Some APIs return 404 instead of 403 to hide resources."],
    [405, "Method Not Allowed", "This URL exists but not for this method, like POST on a read only route.", "Check the Allow header for the methods that work."],
    [406, "Not Acceptable", "The server cannot reply in the format the Accept header asked for.", ""],
    [408, "Request Timeout", "The client took too long to send the request.", "Slow networks or a stalled upload."],
    [409, "Conflict", "The request clashes with the current state, like a duplicate or a version mismatch.", "Reload the item and try again, or pick a different unique value."],
    [410, "Gone", "It existed but was deleted on purpose and will not come back.", ""],
    [411, "Length Required", "The server needs a Content-Length header.", ""],
    [412, "Precondition Failed", "An If-Match or similar header did not match.", "Someone else changed the item first."],
    [413, "Content Too Large", "The request body is bigger than the server allows.", "Raise client_max_body_size in Nginx or the upload limit in your framework."],
    [414, "URI Too Long", "The URL is too long, often from a huge query string.", "Send the data in a POST body instead."],
    [415, "Unsupported Media Type", "The server does not accept this Content-Type.", "Set Content-Type: application/json when sending JSON."],
    [418, "I'm a teapot", "An April Fools' joke from 1998 that some servers still return.", ""],
    [422, "Unprocessable Content", "The JSON is valid but the values failed validation.", "Read the error body. It usually lists the bad fields."],
    [425, "Too Early", "The server will not process a request that might be replayed.", ""],
    [428, "Precondition Required", "The server wants a conditional request, like If-Match.", ""],
    [429, "Too Many Requests", "You hit a rate limit.", "Wait for the Retry-After header, then back off and retry."],
    [431, "Request Header Fields Too Large", "Headers are too big, often from huge cookies.", "Clear cookies for the site."],
    [451, "Unavailable For Legal Reasons", "Blocked for legal reasons, like a court order.", ""],
    [499, "Client Closed Request", "Nginx only. The client gave up before the server answered.", "The backend is slow. Check timeouts."],
    [500, "Internal Server Error", "Something broke on the server.", "Check the server logs for a stack trace. It is not your request's fault, usually."],
    [501, "Not Implemented", "The server does not support this feature or method.", ""],
    [502, "Bad Gateway", "A proxy or load balancer got a bad reply from the app behind it.", "The app may have crashed or is listening on a different port."],
    [503, "Service Unavailable", "The server is overloaded or down for maintenance.", "Retry later. Check health checks and the Retry-After header."],
    [504, "Gateway Timeout", "A proxy waited too long for the app behind it.", "A slow query or external call. Raise the timeout or make the work async."],
    [507, "Insufficient Storage", "The server ran out of space.", ""],
    [511, "Network Authentication Required", "You need to sign in to the network, like hotel or airport Wi-Fi.", ""],
    [520, "Unknown Error (Cloudflare)", "Cloudflare got an empty or odd reply from your server.", ""],
    [521, "Web Server Is Down (Cloudflare)", "Cloudflare could not connect to your server.", "Your server is off or blocking Cloudflare IPs."],
    [522, "Connection Timed Out (Cloudflare)", "Cloudflare could not reach your server in time.", ""],
    [524, "A Timeout Occurred (Cloudflare)", "Your server took more than 100 seconds to answer.", ""]
  ];
  const GROUP = { 1: ["Info", "info"], 2: ["Success", "ok"], 3: ["Redirect", "info"], 4: ["Client error", "warn"], 5: ["Server error", "bad"] };
  DP.register({
    id: "http-status", cat: "network", icon: "http", name: "HTTP Status Codes", short: "HTTP status codes",
    desc: "Look up any HTTP status code in plain words, with what usually causes it and what to check.",
    keywords: "http status code 404 500 401 403 502 504 error response api",
    explain: "<p>Every HTTP response starts with a three digit status. 2xx means it worked, 3xx means go somewhere else, 4xx means the request was wrong, and 5xx means the server failed.</p><p>Search by number or word. Each code has a plain explanation and the first thing to check when you see it in your logs.</p>",
    example: "",
    detect(s) { const n = +s; return /^[1-5]\d\d$/.test(s) && C.some((c) => c[0] === n) ? { score: 74, why: "An HTTP status code", sub: C.find((c) => c[0] === n)[1] } : null; },
    mount(body, api) {
      body.innerHTML = `
        <div class="toolbar">
          <label class="mini-search wide" for="hsQ">${DP.icon("search")}<input id="hsQ" type="search" placeholder="Search 404, timeout, auth…" autocomplete="off"></label>
          <div class="seg" role="group" aria-label="Group" data-grp><button type="button" data-v="" aria-pressed="true">All</button>${[1, 2, 3, 4, 5].map((g) => `<button type="button" data-v="${g}" aria-pressed="false">${g}xx</button>`).join("")}</div>
        </div>
        <div class="status-grid" data-list></div>`;
      const q = $("#hsQ", body);
      let grp = "", first = "";
      function run() {
        const s = q.value.trim().toLowerCase();
        const list = C.filter((c) => (!grp || String(c[0])[0] === grp) && (!s || String(c[0]).startsWith(s) || (c[1] + " " + c[2] + " " + c[3]).toLowerCase().includes(s)));
        first = list[0] ? list[0][0] + " " + list[0][1] : "";
        $("[data-list]", body).innerHTML = list.length ? list.map(([n, name, what, tip]) => { const [g, cls] = GROUP[String(n)[0]]; return `<article class="status-card ${cls}"><div class="sc-top"><span class="code mono">${n}</span><span class="pill ${cls} sm">${g}</span></div><h3>${u.esc(name)}</h3><p>${u.esc(what)}</p>${tip ? `<p class="tip">${DP.icon("zap")}${u.esc(tip)}</p>` : ""}</article>`; }).join("") : '<div class="empty">No status code matches. Try a number like 404 or a word like timeout.</div>';
      }
      q.addEventListener("input", () => { run(); api.remember(q.value); });
      u.$$("[data-grp] button", body).forEach((b) => b.addEventListener("click", () => { grp = b.dataset.v; u.$$("[data-grp] button", body).forEach((x) => x.setAttribute("aria-pressed", x === b)); run(); }));
      return { run, copy: () => first, get: () => q.value, set: (v) => { q.value = v == null ? "" : String(v); run(); }, focus: () => q.focus(), clear: () => { q.value = ""; run(); } };
    }
  });
})();
