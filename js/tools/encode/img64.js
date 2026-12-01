/* Image to Base64: turn an image file into a data URI, CSS and HTML snippets */
(function () {
  const u = DP.u, $ = u.$;
  function sampleImage() {
    const c = document.createElement("canvas"); c.width = 96; c.height = 96;
    const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 96, 96); g.addColorStop(0, "#C2410C"); g.addColorStop(1, "#6E46D9");
    x.fillStyle = g; x.beginPath(); x.roundRect ? x.roundRect(0, 0, 96, 96, 22) : x.rect(0, 0, 96, 96); x.fill();
    x.fillStyle = "#fff"; x.font = "bold 34px ui-monospace, monospace"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("{/}", 48, 50);
    return { url: c.toDataURL("image/png"), name: "sample-icon.png", size: Math.round((c.toDataURL("image/png").length - 22) * 0.75) };
  }
  DP.register({
    id: "img-base64", cat: "encode", icon: "img64", name: "Image to Base64", short: "image data URIs",
    desc: "Turn an image into a data URI with ready CSS, HTML and Markdown snippets. Nothing is uploaded.",
    keywords: "image base64 data uri png jpg svg webp icon css embed",
    explain: "<p>A data URI puts a whole file inside a string like <code>data:image/png;base64,iVBOR…</code>. Browsers can show it without a separate download.</p><p>Use it for tiny icons in CSS, images in HTML emails, or test fixtures. Avoid it for big photos, because Base64 makes files about a third larger and they cannot be cached separately.</p>",
    example: null,
    mount(body, api) {
      body.innerHTML = `
        <div class="panes two">
          <div class="pane drop-zone" data-zone>
            <label class="drop-target" for="imgFile">
              <span class="ti xl" data-cat="encode">${DP.icon("upload")}</span>
              <b>Drop an image here, or choose a file</b>
              <span class="dim">PNG, JPG, GIF, WebP, SVG or ICO, up to 10 MB</span>
              <input type="file" id="imgFile" accept="image/*" class="visually-hidden">
            </label>
            <div class="img-preview big" data-prev></div>
          </div>
          <div class="pane"><div class="pane-head"><h2>Snippets</h2><span class="meta" data-meta></span></div><div data-rows></div></div>
        </div>`;
      let current = null;
      function show(d) {
        current = d;
        const img = new Image();
        img.onload = () => {
          const b64Len = d.url.length - d.url.indexOf(",") - 1;
          $("[data-meta]", body).textContent = `${img.naturalWidth} × ${img.naturalHeight} · ${u.bytes(d.size)} → ${u.bytes(b64Len)} as Base64`;
          const rows = $("[data-rows]", body); rows.innerHTML = "";
          const short = (s) => u.esc(s.length > 140 ? s.slice(0, 140) + "…" : s);
          rows.appendChild(DP.ui.rows([
            { k: "Data URI", v: d.url, html: short(d.url) },
            { k: "CSS background", v: `background-image: url("${d.url}");`, html: short(`background-image: url("${d.url}");`) },
            { k: "HTML img", v: `<img src="${d.url}" alt="" width="${img.naturalWidth}" height="${img.naturalHeight}">`, html: short(`<img src="${d.url}" alt="">`) },
            { k: "Markdown", v: `![image](${d.url})`, html: short(`![image](${d.url})`) },
            { k: "Base64 only", v: d.url.slice(d.url.indexOf(",") + 1), html: short(d.url.slice(d.url.indexOf(",") + 1)) }
          ]));
          if (b64Len > 100 * 1024) rows.insertAdjacentHTML("beforeend", DP.ui.msg({ t: "warn", text: "This is over 100 KB as Base64. A normal image file will load faster for anything this big." }));
        };
        img.src = d.url;
        $("[data-prev]", body).innerHTML = `<img src="${u.attr(d.url)}" alt="Preview of ${u.attr(d.name)}"><span class="cap mono">${u.esc(d.name)}</span>`;
      }
      const load = (f) => { if (!/^image\//.test(f.type)) { u.toast("That is not an image file"); return; } DP.ui.readFile(f, "dataurl", (url) => show({ url, name: f.name, size: f.size })); };
      $("#imgFile", body).addEventListener("change", (e) => e.target.files[0] && load(e.target.files[0]));
      DP.ui.droppable($("[data-zone]", body), load);
      return { run: () => current && show(current), copy: () => (current ? current.url : ""), get: () => "", set: () => show(sampleImage()), focus: () => $("#imgFile", body).focus(), clear: () => show(sampleImage()) };
    }
  });
})();
