/* User agent parser: browser, engine, OS, device and bots */
(function () {
  const BOTS = [["Googlebot", /Googlebot\/?([\d.]*)/], ["Bingbot", /bingbot\/?([\d.]*)/i], ["DuckDuckBot", /DuckDuckBot\/?([\d.]*)/], ["GPTBot", /GPTBot\/?([\d.]*)/], ["ClaudeBot", /ClaudeBot\/?([\d.]*)/], ["Applebot", /Applebot\/?([\d.]*)/], ["Facebook crawler", /facebookexternalhit\/?([\d.]*)/], ["WhatsApp preview", /WhatsApp\/?([\d.]*)/], ["Slack preview", /Slackbot/], ["curl", /^curl\/([\d.]+)/], ["Wget", /Wget\/([\d.]+)/], ["Postman", /PostmanRuntime\/([\d.]+)/], ["Python requests", /python-requests\/([\d.]+)/], ["Node fetch", /node-fetch|undici/], ["Go HTTP client", /Go-http-client\/([\d.]+)/], ["Java", /^Java\/([\d._]+)/], ["okhttp", /okhttp\/([\d.]+)/]];
  const BROWSERS = [["Edge", /Edg(?:e|A|iOS)?\/([\d.]+)/], ["Opera", /(?:OPR|Opera)\/([\d.]+)/], ["Samsung Internet", /SamsungBrowser\/([\d.]+)/], ["UC Browser", /UCBrowser\/([\d.]+)/], ["Vivaldi", /Vivaldi\/([\d.]+)/], ["Brave", /Brave\/([\d.]+)/], ["Firefox", /(?:Firefox|FxiOS)\/([\d.]+)/], ["Chrome", /(?:Chrome|CriOS)\/([\d.]+)/], ["Safari", /Version\/([\d.]+).*Safari/], ["Internet Explorer", /(?:MSIE |rv:)([\d.]+).*Trident|Trident.*rv:([\d.]+)/]];
  function parse(ua) {
    const r = {};
    const bot = BOTS.find(([, re]) => re.test(ua));
    if (bot) { const m = bot[1].exec(ua); r.bot = bot[0] + (m && m[1] ? " " + m[1] : ""); }
    const b = BROWSERS.find(([, re]) => re.test(ua));
    if (b) { const m = b[1].exec(ua); r.browser = b[0]; r.version = (m[1] || m[2] || "").split(".")[0]; r.full = m[1] || m[2] || ""; }
    r.engine = /Trident/.test(ua) ? "Trident" : /Gecko\/\d/.test(ua) && /Firefox/.test(ua) ? "Gecko" : /Chrome|CriOS|Edg|OPR|SamsungBrowser/.test(ua) && !/(iPhone|iPad|iPod)/.test(ua) ? "Blink" : /AppleWebKit/.test(ua) ? "WebKit" : "";
    let m;
    if ((m = /Windows NT ([\d.]+)/.exec(ua))) r.os = "Windows " + ({ "10.0": "10 or 11", "6.3": "8.1", "6.2": "8", "6.1": "7" }[m[1]] || m[1]);
    else if ((m = /(?:iPhone|CPU) OS ([\d_]+)/.exec(ua))) r.os = (/iPad/.test(ua) ? "iPadOS " : "iOS ") + m[1].replace(/_/g, ".");
    else if ((m = /Android ([\d.]+)/.exec(ua))) r.os = "Android " + m[1];
    else if ((m = /Mac OS X ([\d_.]+)/.exec(ua))) r.os = "macOS " + m[1].replace(/_/g, ".");
    else if (/CrOS/.test(ua)) r.os = "ChromeOS";
    else if (/Linux/.test(ua)) r.os = "Linux";
    r.device = r.bot ? "Bot or script" : /iPad|Tablet|Android(?!.*Mobile)/.test(ua) ? "Tablet" : /Mobi|iPhone|iPod|Android.*Mobile/.test(ua) ? "Phone" : r.os ? "Desktop" : "Unknown";
    if ((m = /Android [\d.]+; ([^;)]+?)(?: Build|\))/.exec(ua)) && !/^(K|wv)$/.test(m[1].trim())) r.model = m[1].trim();
    if (/iPhone/.test(ua)) r.model = "iPhone"; else if (/iPad/.test(ua)) r.model = "iPad";
    r.webview = /; wv\)|FBAN|FBAV|Instagram|Line\//.test(ua);
    return r;
  }
  DP.register({
    id: "user-agent", cat: "network", icon: "ua", name: "User Agent Parser", short: "user agent strings",
    desc: "Read a user agent string as browser, version, engine, operating system, device and known bots.",
    keywords: "user agent ua parse browser os device bot crawler header",
    explain: "<p>Browsers and HTTP clients send a <code>User-Agent</code> header describing themselves. It shows up in access logs, analytics and bug reports, but it is long and confusing because every browser pretends to be Mozilla and Safari for old compatibility reasons.</p><p>Paste one from a log to see what actually made the request. It starts with your own browser's user agent. Note that newer Windows 11 still reports Windows NT 10.0.</p>",
    example: navigator.userAgent,
    detect(s) { return /^Mozilla\/\d|^curl\/|^PostmanRuntime|^python-requests|^okhttp|Googlebot/.test(s) ? { score: 88, why: "A user agent string", sub: "See the browser, OS and device" } : null; },
    transform: {
      input: { label: "User agent", placeholder: "Mozilla/5.0 (…)", size: "tiny" },
      layout: "stack", outputLabel: "Parsed",
      run(src) {
        const r = parse(src.trim());
        return {
          rows: [
            r.bot ? { k: "Bot or client", v: r.bot, sub: "Not a person using a browser" } : null,
            { k: "Browser", v: r.browser ? `${r.browser} ${r.version}` : "Unknown", sub: r.full ? "Full version " + r.full : "" },
            { k: "Engine", v: r.engine || "Unknown" }, { k: "Operating system", v: r.os || "Unknown" },
            { k: "Device", v: r.device + (r.model ? " · " + r.model : "") },
            r.webview ? { k: "In app browser", v: "Yes", sub: "Opened inside an app like Instagram or a WebView", copy: false } : null
          ],
          copy: [r.browser && `${r.browser} ${r.version}`, r.os, r.device].filter(Boolean).join(" · ")
        };
      }
    }
  });
})();
