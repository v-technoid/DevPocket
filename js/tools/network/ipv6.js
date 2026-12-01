/* IPv6 expander, compressor and classifier */
(function () {
  const u = DP.u;
  function parse(s) {
    let ip = s.trim().replace(/^\[|\]$/g, ""), pre = null, zone = "";
    const m = /^(.*?)(?:%([\w.]+))?(?:\/(\d{1,3}))?$/.exec(ip); ip = m[1]; zone = m[2] || ""; if (m[3] != null) pre = +m[3];
    if (pre != null && pre > 128) throw new Error("The prefix must be 0 to 128");
    let v4 = null;
    const tail = /(\d+\.\d+\.\d+\.\d+)$/.exec(ip);
    if (tail) { const o = tail[1].split(".").map(Number); if (o.some((x) => x > 255)) throw new Error("The IPv4 part is not valid"); v4 = tail[1]; ip = ip.slice(0, -tail[1].length) + ((o[0] << 8) | o[1]).toString(16) + ":" + ((o[2] << 8) | o[3]).toString(16); }
    if ((ip.match(/::/g) || []).length > 1) throw new Error(":: can appear only once");
    let groups;
    if (ip.includes("::")) { const [a, b] = ip.split("::"); const A = a ? a.split(":") : [], B = b ? b.split(":") : []; if (A.length + B.length > 7) throw new Error("Too many groups"); groups = A.concat(Array(8 - A.length - B.length).fill("0"), B); }
    else groups = ip.split(":");
    if (groups.length !== 8 || groups.some((g) => !/^[0-9a-f]{1,4}$/i.test(g))) throw new Error("An IPv6 address has 8 groups of 1 to 4 hex digits");
    return { g: groups.map((x) => parseInt(x, 16)), pre, zone, v4 };
  }
  const full = (g) => g.map((x) => x.toString(16).padStart(4, "0")).join(":");
  function compress(g) {
    let best = [-1, 0], cur = [-1, 0];
    g.forEach((x, i) => { if (x === 0) { if (cur[0] < 0) cur = [i, 1]; else cur[1]++; if (cur[1] > best[1]) best = cur.slice(); } else cur = [-1, 0]; });
    const h = g.map((x) => x.toString(16));
    if (best[1] < 2) return h.join(":");
    const a = h.slice(0, best[0]).join(":"), b = h.slice(best[0] + best[1]).join(":");
    return a + "::" + b;
  }
  function kind(g) {
    const s = full(g);
    if (g.every((x) => x === 0)) return ["Unspecified", "info", "Means no address, like 0.0.0.0"];
    if (g.slice(0, 7).every((x) => x === 0) && g[7] === 1) return ["Loopback", "info", "This machine, like 127.0.0.1"];
    if (g.slice(0, 5).every((x) => x === 0) && g[5] === 0xffff) return ["IPv4 mapped", "info", "An IPv4 address carried in IPv6"];
    if ((g[0] & 0xffc0) === 0xfe80) return ["Link local", "warn", "Only works on the local network segment"];
    if ((g[0] & 0xfe00) === 0xfc00) return ["Unique local", "ok", "Private, like 10.0.0.0/8 in IPv4"];
    if ((g[0] & 0xff00) === 0xff00) return ["Multicast", "info", ""];
    if (g[0] === 0x2001 && g[1] === 0x0db8) return ["Documentation", "info", "Reserved for examples, never routed"];
    if (g[0] === 0x64 && g[1] === 0xff9b) return ["NAT64", "info", "IPv4 reached through IPv6"];
    if ((g[0] & 0xe000) === 0x2000) return ["Global unicast", "warn", "A public internet address"];
    return ["Reserved", "info", s];
  }
  DP.register({
    id: "ipv6", cat: "network", icon: "ipv6", name: "IPv6 Tool", short: "IPv6 addresses",
    desc: "Expand and compress IPv6 addresses, see their type and prefix range, and get the reverse DNS name.",
    keywords: "ipv6 expand compress address prefix subnet link local ula reverse dns ip6.arpa",
    explain: "<p>IPv6 addresses are 128 bits, written as eight groups of hex. Zeros can be shortened, so <code>2001:0db8:0000:0000:0000:0000:0000:0001</code> is the same as <code>2001:db8::1</code>. Comparing addresses in logs and firewall rules is much easier once they are in the same form.</p><p>Paste an address, with or without a <code>/64</code> style prefix, to get both forms, its type, the network range and the PTR name for reverse DNS.</p>",
    example: "2001:db8:85a3::8a2e:370:7334/64",
    detect(s) { return /^\[?[0-9a-f:]*:[0-9a-f:]*[0-9a-f](?:%\w+)?\]?(\/\d{1,3})?$/i.test(s) && (s.match(/:/g) || []).length >= 2 && !/^\d+:\d+(:\d+)?$/.test(s) ? { score: 84, why: "An IPv6 address", sub: "Expand it and see its type" } : null; },
    transform: {
      input: { label: "IPv6 address", placeholder: "2001:db8::1/64 or fe80::1%eth0", size: "tiny" },
      layout: "stack", outputLabel: "Address",
      run(src) {
        let r; try { r = parse(src); } catch (e) { return { msg: { t: "bad", text: e.message + "." } }; }
        const [k, kc, ks] = kind(r.g);
        const rows = [{ k: "Compressed", v: compress(r.g) + (r.pre != null ? "/" + r.pre : ""), sub: "RFC 5952, the standard short form" }, { k: "Expanded", v: full(r.g) }, { k: "Type", html: `<span class="pill ${kc}">${k}</span> <span class="dim">${u.esc(ks)}</span>`, v: k }];
        if (r.zone) rows.push({ k: "Zone", v: r.zone, sub: "The network interface, only meaningful on this machine" });
        if (r.v4 || (r.g.slice(0, 5).every((x) => x === 0) && r.g[5] === 0xffff)) rows.push({ k: "IPv4 inside", v: [r.g[6] >> 8, r.g[6] & 255, r.g[7] >> 8, r.g[7] & 255].join(".") });
        if (r.pre != null) {
          const bits = r.g.map((x) => x.toString(2).padStart(16, "0")).join("");
          const net = bits.slice(0, r.pre).padEnd(128, "0"), last = bits.slice(0, r.pre).padEnd(128, "1");
          const toG = (b) => b.match(/.{16}/g).map((x) => parseInt(x, 2));
          rows.push({ k: "Network", v: compress(toG(net)) + "/" + r.pre }, { k: "Range", v: `${compress(toG(net))} to ${compress(toG(last))}` }, { k: "Addresses", v: r.pre >= 76 ? (2 ** (128 - r.pre)).toLocaleString() : `2^${128 - r.pre}`, sub: r.pre === 64 ? "A /64 is the normal size for one LAN" : r.pre === 48 ? "A /48 is a typical site allocation, 65,536 /64 subnets" : r.pre === 56 ? "A /56 is a typical home allocation, 256 /64 subnets" : "", copy: false });
        }
        rows.push({ k: "Reverse DNS", v: full(r.g).replace(/:/g, "").split("").reverse().join(".") + ".ip6.arpa" });
        return { rows, copy: compress(r.g) };
      }
    }
  });
})();
