/* SVG optimizer: strip editor junk, round numbers, shorten colours, and preview */
(function () {
  const u = DP.u;
  const SAMPLE = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<!-- Created with Inkscape (http://www.inkscape.org/) -->
<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" xmlns:sodipodi="http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd" xmlns:xlink="http://www.w3.org/1999/xlink" width="48.000000" height="48.000000" viewBox="0 0 48.000000 48.000000" version="1.1" id="svg8" inkscape:version="1.3" sodipodi:docname="logo.svg">
  <sodipodi:namedview id="base" pagecolor="#ffffff" inkscape:zoom="7.9195959" />
  <metadata id="metadata5"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"></rdf:RDF></metadata>
  <defs id="defs2" />
  <g id="layer1" inkscape:label="Layer 1" inkscape:groupmode="layer">
    <rect style="fill:#ffffff;fill-opacity:1;stroke:none" id="rect10" width="48.000000" height="48.000000" x="0.000000" y="0.000000" rx="10.666667" />
    <path style="fill:#c2410c;stroke:#000000;stroke-width:0.000000" d="M 12.000000,14.333333 L 24.000000,8.666667 L 36.000000,14.333333 L 36.000000,30.000000 C 36.000000,35.500000 30.666667,39.333333 24.000000,41.333333 C 17.333333,39.333333 12.000000,35.500000 12.000000,30.000000 Z" id="path12" />
    <g id="g20"></g>
  </g>
</svg>`;
  const EDITOR_NS = /^(inkscape|sodipodi|sketch|serif|figma|xmlns:(inkscape|sodipodi|sketch|serif|figma|rdf|dc|cc))/;
  function optimise(src, o) {
    const doc = new DOMParser().parseFromString(src.trim(), "image/svg+xml");
    if (doc.getElementsByTagName("parsererror").length) throw new Error("This is not valid SVG markup");
    const svg = doc.documentElement;
    const walk = (n) => {
      Array.from(n.childNodes).forEach((c) => {
        if (c.nodeType === 8 || c.nodeType === 7) { c.remove(); return; }
        if (c.nodeType === 3) { if (!c.nodeValue.trim()) c.remove(); return; }
        if (c.nodeType !== 1) return;
        const name = c.nodeName;
        if (/^(sodipodi:namedview|metadata)$/.test(name) || (o.title && /^(title|desc)$/.test(name))) { c.remove(); return; }
        Array.from(c.attributes).forEach((a) => { if (EDITOR_NS.test(a.name) || (o.ids && a.name === "id" && !src.includes(`#${a.value}"`) && !src.includes(`#${a.value})`) && !src.includes(`#${a.value}'`)) || a.name === "data-name") c.removeAttribute(a.name); });
        walk(c);
        if ((name === "g" || name === "defs") && !c.childNodes.length && !c.attributes.length) c.remove();
        else if ((name === "g" || name === "defs") && !c.childNodes.length) c.remove();
      });
    };
    Array.from(svg.attributes).forEach((a) => { if (EDITOR_NS.test(a.name) || a.name === "version" || (o.ids && a.name === "id") || (a.name === "xmlns:xlink" && !/xlink:/.test(svg.innerHTML))) svg.removeAttribute(a.name); });
    walk(svg);
    let out = new XMLSerializer().serializeToString(svg);
    const p = +o.precision;
    out = out.replace(/(-?\d*\.\d+)(?![\w.])/g, (m) => { let v = (+(+m).toFixed(p)).toString(); return v.replace(/^0\./, ".").replace(/^-0\./, "-."); })
      .replace(/(\d)\.0+(?=[^\d])/g, "$1")
      .replace(/#([0-9a-f])\1([0-9a-f])\2([0-9a-f])\3\b/gi, "#$1$2$3")
      .replace(/\s*(fill-opacity|stroke-opacity|opacity):1(;|")/g, "$2").replace(/;stroke-width:0(;|")/g, "$1").replace(/style=";?"/g, "")
      .replace(/ d="([^"]+)"/g, (m, d) => ' d="' + d.replace(/\s*,\s*/g, ",").replace(/\s+/g, " ").replace(/ ?([MLCSQTAZHVmlcsqtazhv]) ?/g, "$1").replace(/,(-)/g, "$1").replace(/ (-)/g, "$1").trim() + '"')
      .replace(/>\s+</g, "><").replace(/\s{2,}/g, " ");
    return out;
  }
  DP.register({
    id: "svg-optimizer", cat: "design", icon: "svg", name: "SVG Optimizer", short: "SVG optimisation",
    desc: "Shrink SVG files from Figma, Illustrator or Inkscape by removing editor data and rounding numbers, with a live preview.",
    keywords: "svg optimize minify compress icon inkscape figma illustrator svgo",
    explain: "<p>SVG files exported from design tools carry editor data, comments, empty groups and numbers with six decimals. None of it changes how the image looks, but it can make an icon several times bigger than it needs to be.</p><p>Compare the two previews before you ship. If anything moves, raise the decimal places. IDs used by gradients, masks or <code>&lt;use&gt;</code> are kept.</p>",
    example: { input: SAMPLE },
    detect(s) { return /^(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)?<svg[\s>]/i.test(s) ? { score: 84, why: "An SVG image", sub: "Shrink it and preview it" } : null; },
    transform: {
      input: { label: "SVG", placeholder: "Paste SVG markup or drop a .svg file", drop: "text" },
      outputLabel: "Optimised", slow: true,
      options: [
        { id: "precision", type: "select", label: "Decimals", choices: [["0", "0"], ["1", "1"], ["2", "2"], ["3", "3"]], value: "2" },
        { id: "ids", type: "check", label: "Remove unused IDs", value: true },
        { id: "title", type: "check", label: "Remove title and desc", value: false }
      ],
      run(src, o) {
        let out; try { out = optimise(src, o); } catch (e) { return { msg: { t: "bad", text: e.message + "." } }; }
        const a = u.enc.encode(src).length, b = u.enc.encode(out).length;
        const uri = (s) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
        return {
          out, meta: `${u.bytes(a)} → ${u.bytes(b)} · ${Math.round((1 - b / a) * 100)}% smaller`,
          rows: [{ k: "Data URI", v: uri(out), html: u.esc(uri(out).slice(0, 90)) + "…", sub: "For CSS background-image or img src" }],
          html: `<h3 class="sub-h">${DP.icon("svg")}Before and after</h3><div class="svg-compare"><figure><img src="${u.attr(uri(src))}" alt="Original SVG"><figcaption>Original · ${u.bytes(a)}</figcaption></figure><figure><img src="${u.attr(uri(out))}" alt="Optimised SVG"><figcaption>Optimised · ${u.bytes(b)}</figcaption></figure></div>`
        };
      }
    }
  });
})();
