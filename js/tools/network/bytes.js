/* Data size converter: KB vs KiB, plus download times */
(function () {
  const u = DP.u;
  const UNITS = { b: 1, byte: 1, bytes: 1, kb: 1e3, mb: 1e6, gb: 1e9, tb: 1e12, pb: 1e15, kib: 1024, mib: 1024 ** 2, gib: 1024 ** 3, tib: 1024 ** 4, pib: 1024 ** 5, k: 1e3, m: 1e6, g: 1e9, t: 1e12 };
  const fmt = (n) => (n >= 100 ? Math.round(n).toLocaleString() : n >= 1 ? +n.toFixed(2) + "" : n > 0 ? +n.toPrecision(3) + "" : "0");
  const dur = (s) => (s < 1 ? "under a second" : s < 60 ? Math.round(s) + " sec" : s < 3600 ? Math.round(s / 60) + " min" : s < 86400 ? (s / 3600).toFixed(1) + " hours" : (s / 86400).toFixed(1) + " days");
  DP.register({
    id: "bytes", cat: "network", icon: "bytes", name: "Data Size Converter", short: "data sizes",
    desc: "Convert bytes, KB, MB and GB, see the KiB and GiB difference, and estimate download times.",
    keywords: "bytes kb mb gb tb kib mib gib convert file size storage bandwidth download",
    explain: "<p>There are two kinds of kilobyte. Disk makers and network speeds use powers of 1000 (KB, MB, GB). Operating systems and memory often use powers of 1024 (KiB, MiB, GiB). That is why a 1 TB drive shows up as about 931 GB in Windows.</p><p>Type a size like <code>1.5 GB</code>, <code>512 MiB</code> or a plain number of bytes. You also get how long it takes to download on common connections. Internet speeds are in bits, so 100 Mbps moves about 12.5 MB a second.</p>",
    example: "4.7 GB",
    detect(s) { return /^\d+(\.\d+)?\s*(b|kb|mb|gb|tb|kib|mib|gib|tib)$/i.test(s) ? { score: 82, why: "A data size", sub: "Convert units and see download time" } : null; },
    transform: {
      input: { label: "Size", placeholder: "1.5 GB, 512 MiB or 1073741824", size: "tiny" },
      layout: "stack", outputLabel: "Sizes",
      run(src) {
        const m = /^\s*([\d.,]+)\s*([a-z]*)\s*$/i.exec(src);
        if (!m) return { msg: { t: "bad", text: "Type a number and a unit, like 1.5 GB." } };
        const n = parseFloat(m[1].replace(/,/g, "")), unit = (m[2] || "b").toLowerCase();
        if (!(unit in UNITS) || isNaN(n)) return { msg: { t: "bad", text: `I don't know the unit “${m[2]}”. Use B, KB, MB, GB, TB, KiB, MiB, GiB or TiB.` } };
        const b = n * UNITS[unit];
        const speeds = [["4G phone, 20 Mbps", 20e6], ["Home broadband, 100 Mbps", 100e6], ["Fibre, 1 Gbps", 1e9]];
        return {
          rows: [
            { k: "Bytes", v: Math.round(b).toLocaleString(), sub: (b * 8).toLocaleString() + " bits" },
            { k: "Decimal", v: `${fmt(b / 1e3)} KB · ${fmt(b / 1e6)} MB · ${fmt(b / 1e9)} GB`, sub: "Powers of 1000, used by disks and networks", copy: false },
            { k: "Binary", v: `${fmt(b / 1024)} KiB · ${fmt(b / 1024 ** 2)} MiB · ${fmt(b / 1024 ** 3)} GiB`, sub: "Powers of 1024, used by Windows and RAM", copy: false },
            { k: "Best fit", v: b >= 1e12 ? fmt(b / 1e12) + " TB" : b >= 1e9 ? fmt(b / 1e9) + " GB" : b >= 1e6 ? fmt(b / 1e6) + " MB" : b >= 1e3 ? fmt(b / 1e3) + " KB" : Math.round(b) + " B" },
            ...speeds.map(([l, s]) => ({ k: "Download", v: dur((b * 8) / s), sub: l, copy: false }))
          ],
          copy: String(Math.round(b))
        };
      }
    }
  });
})();
