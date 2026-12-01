/* MIME type lookup: file extension to Content-Type and back */
(function () {
  const u = DP.u, $ = u.$;
  const M = [
    ["Text and code", [["html htm", "text/html"], ["css", "text/css"], ["js mjs cjs", "text/javascript", "application/javascript is older but still common"], ["json", "application/json"], ["jsonld", "application/ld+json"], ["map", "application/json", "Source maps"], ["xml", "application/xml", "text/xml also works"], ["txt", "text/plain"], ["csv", "text/csv"], ["tsv", "text/tab-separated-values"], ["md markdown", "text/markdown"], ["yaml yml", "application/yaml", "Registered in 2024. text/yaml is still seen"], ["toml", "application/toml"], ["ics", "text/calendar"], ["vtt", "text/vtt", "Video subtitles"], ["wasm", "application/wasm", "Must be exact for streaming compile"], ["webmanifest", "application/manifest+json"], ["graphql gql", "application/graphql"], ["sh", "application/x-sh"], ["sql", "application/sql"]]],
    ["Images", [["png", "image/png"], ["jpg jpeg", "image/jpeg"], ["gif", "image/gif"], ["webp", "image/webp"], ["avif", "image/avif"], ["svg", "image/svg+xml"], ["ico", "image/vnd.microsoft.icon", "image/x-icon is common too"], ["bmp", "image/bmp"], ["tif tiff", "image/tiff"], ["heic", "image/heic", "iPhone photos"], ["jxl", "image/jxl"]]],
    ["Audio and video", [["mp3", "audio/mpeg"], ["wav", "audio/wav"], ["ogg oga", "audio/ogg"], ["m4a", "audio/mp4"], ["aac", "audio/aac"], ["flac", "audio/flac"], ["opus", "audio/opus"], ["mp4 m4v", "video/mp4"], ["webm", "video/webm"], ["mov", "video/quicktime"], ["mkv", "video/x-matroska"], ["avi", "video/x-msvideo"], ["m3u8", "application/vnd.apple.mpegurl", "HLS playlists"], ["mpd", "application/dash+xml", "DASH manifests"]]],
    ["Fonts", [["woff2", "font/woff2"], ["woff", "font/woff"], ["ttf", "font/ttf"], ["otf", "font/otf"], ["eot", "application/vnd.ms-fontobject", "Old Internet Explorer only"]]],
    ["Documents", [["pdf", "application/pdf"], ["doc", "application/msword"], ["docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"], ["xls", "application/vnd.ms-excel"], ["xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"], ["ppt", "application/vnd.ms-powerpoint"], ["pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation"], ["odt", "application/vnd.oasis.opendocument.text"], ["rtf", "application/rtf"], ["epub", "application/epub+zip"]]],
    ["Archives and binaries", [["zip", "application/zip"], ["gz tgz", "application/gzip"], ["tar", "application/x-tar"], ["7z", "application/x-7z-compressed"], ["rar", "application/vnd.rar"], ["br", "application/x-brotli"], ["bin", "application/octet-stream", "Any unknown binary. Browsers download it"], ["exe", "application/vnd.microsoft.portable-executable"], ["apk", "application/vnd.android.package-archive"], ["dmg", "application/x-apple-diskimage"], ["jar", "application/java-archive"]]],
    ["Forms and APIs", [["", "application/x-www-form-urlencoded", "Normal HTML form posts"], ["", "multipart/form-data", "Forms with file uploads"], ["", "application/problem+json", "Standard API error bodies, RFC 9457"], ["", "text/event-stream", "Server sent events"], ["", "application/x-ndjson", "One JSON object per line, used for streaming"], ["", "application/grpc", "gRPC"], ["", "application/protobuf", "Protocol Buffers"]]]
  ];
  DP.register({
    id: "mime", cat: "network", icon: "mime", name: "MIME Types", short: "MIME types",
    desc: "Find the right Content-Type for any file extension, or the extension for a MIME type, with notes on common traps.",
    keywords: "mime type content-type extension media type file header",
    explain: "<p>Servers send a <code>Content-Type</code> header so browsers know how to handle a file. A wrong type causes real bugs: scripts that will not run, fonts that fail CORS, WebAssembly that cannot stream, and files that download instead of display.</p><p>Search by extension like <code>.webp</code> or by type like <code>json</code>. Click any type to copy it.</p>",
    example: "",
    detect(s) { return /^\.?[a-z0-9]{2,5}$/i.test(s) && M.some(([, l]) => l.some(([e]) => e.split(" ").includes(s.replace(/^\./, "").toLowerCase()))) && s.startsWith(".") ? { score: 75, why: "A file extension", sub: "Find its MIME type" } : /^(application|text|image|audio|video|font|multipart)\/[\w.+-]+$/.test(s) ? { score: 82, why: "A MIME type", sub: "See what files use it" } : null; },
    mount(body, api) {
      body.innerHTML = `<div class="toolbar"><label class="mini-search wide" for="mmQ">${DP.icon("search")}<input id="mmQ" type="search" placeholder="Search .png, json, video…" autocomplete="off"></label></div><div class="cheat" data-list></div>`;
      const q = $("#mmQ", body); let first = "";
      function run() {
        const s = q.value.trim().toLowerCase().replace(/^\./, ""); first = "";
        let html = "";
        M.forEach(([sec, list]) => {
          const items = list.filter(([e, t, n]) => !s || e.split(" ").some((x) => x.startsWith(s)) || t.includes(s) || (n || "").toLowerCase().includes(s) || sec.toLowerCase().includes(s));
          if (!items.length) return; if (!first) first = items[0][1];
          html += `<section class="cheat-sec"><h3>${sec}<span class="count">${items.length}</span></h3>${items.map(([e, t, n]) => `<div class="cheat-row"><code class="cmd">${e ? e.split(" ").map((x) => "." + x).join("  ") : "—"}</code><span class="what"><b class="mono mime-t">${u.esc(t)}</b>${n ? `<br><span class="dim">${u.esc(n)}</span>` : ""}</span><button type="button" class="copy" data-t="${u.attr(t)}" aria-label="Copy ${u.attr(t)}" title="Copy">${DP.icon("copy")}</button></div>`).join("")}</section>`;
        });
        $("[data-list]", body).innerHTML = html || `<div class="empty">No match. Unknown binary files use application/octet-stream.</div>`;
        u.$$("[data-t]", body).forEach((b) => b.addEventListener("click", () => u.copy(b.dataset.t, b)));
      }
      q.addEventListener("input", () => { run(); if (q.value.length > 1) api.remember(q.value); });
      return { run, copy: () => first, get: () => q.value, set: (v) => { q.value = v ? String(v) : ""; run(); }, focus: () => q.focus(), clear: () => { q.value = ""; run(); } };
    }
  });
})();
