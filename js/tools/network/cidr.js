/* IPv4 subnet and CIDR calculator */
(function () {
  const u = DP.u;
  const toInt = (ip) => ip.split(".").reduce((a, o) => (a << 8) + +o, 0) >>> 0;
  const toIp = (n) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join(".");
  const bin = (n) => [24, 16, 8, 0].map((s) => ((n >>> s) & 255).toString(2).padStart(8, "0")).join(".");
  const validIp = (s) => /^(\d{1,3}\.){3}\d{1,3}$/.test(s) && s.split(".").every((o) => +o <= 255);
  function kind(n) {
    const inR = (a, bits) => (n & (bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0)) >>> 0 === toInt(a);
    if (inR("10.0.0.0", 8) || inR("172.16.0.0", 12) || inR("192.168.0.0", 16)) return ["Private", "ok", "Only reachable inside a local network or VPC"];
    if (inR("127.0.0.0", 8)) return ["Loopback", "info", "This machine itself"];
    if (inR("169.254.0.0", 16)) return ["Link local", "warn", "Self assigned when DHCP failed"];
    if (inR("100.64.0.0", 10)) return ["Carrier grade NAT", "info", "Shared address space used by ISPs and Tailscale"];
    if (inR("224.0.0.0", 4)) return ["Multicast", "info", ""];
    if (inR("0.0.0.0", 8)) return ["This network", "info", ""];
    return ["Public", "warn", "Reachable on the internet"];
  }
  DP.register({
    id: "cidr", cat: "network", icon: "cidr", name: "Subnet Calculator", short: "subnets and CIDR",
    desc: "Work out the network, broadcast, host range and mask for any IPv4 CIDR, and split it into smaller subnets.",
    keywords: "cidr subnet ip ipv4 netmask calculator vpc network range broadcast hosts",
    explain: "<p>CIDR notation like <code>10.0.0.0/16</code> describes a block of IP addresses. The number after the slash is how many bits are fixed. A smaller number means a bigger block: /24 has 256 addresses, /16 has 65,536.</p><p>Use this when you plan AWS, GCP or Azure VPC subnets, write firewall rules, or debug why two networks overlap. It also tells you if an address is private, public or loopback.</p>",
    example: { input: "10.20.0.0/16", opts: { split: 20 } },
    detect(s) { return /^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$/.test(s) && validIp(s.split("/")[0]) ? { score: 86, why: s.includes("/") ? "A CIDR block" : "An IPv4 address", sub: "See its range, mask and type" } : null; },
    transform: {
      input: { label: "IP and prefix", placeholder: "192.168.1.10/24 or 10.0.0.0 255.255.0.0", size: "tiny" },
      layout: "stack", outputLabel: "Network",
      options: [{ id: "split", type: "number", label: "Split into /", value: 24, min: 1, max: 32 }],
      run(src, o) {
        let s = src.trim(), ip, pre;
        const m1 = /^([\d.]+)\s*\/\s*(\d{1,2})$/.exec(s), m2 = /^([\d.]+)\s+([\d.]+)$/.exec(s);
        if (m1) { ip = m1[1]; pre = +m1[2]; }
        else if (m2 && validIp(m2[2])) { ip = m2[1]; const mk = toInt(m2[2]); pre = bin(mk).replace(/\./g, "").indexOf("0"); if (pre < 0) pre = 32; if (((~0 << (32 - pre)) >>> 0) !== mk && pre !== 0) return { msg: { t: "bad", text: "That netmask is not valid. A mask must be ones followed by zeros, like 255.255.255.0." } }; }
        else if (validIp(s)) { ip = s; pre = 32; }
        if (!ip || !validIp(ip) || pre > 32) return { msg: { t: "bad", html: "<b>Use an IPv4 address with a prefix</b>, like 192.168.1.0/24 or 10.0.0.5 255.255.255.0." } };
        const n = toInt(ip), mask = pre === 0 ? 0 : (~0 << (32 - pre)) >>> 0, net = (n & mask) >>> 0, bc = (net | ~mask) >>> 0;
        const total = Math.pow(2, 32 - pre), usable = pre >= 31 ? total : total - 2;
        const [k, kc, ksub] = kind(net);
        const first = pre >= 31 ? net : net + 1, last = pre >= 31 ? bc : bc - 1;
        const rows = [
          { k: "CIDR", v: `${toIp(net)}/${pre}` }, { k: "Network", v: toIp(net) }, { k: "First host", v: toIp(first) }, { k: "Last host", v: toIp(last) }, { k: "Broadcast", v: pre >= 31 ? "none" : toIp(bc) },
          { k: "Netmask", v: toIp(mask) }, { k: "Wildcard", v: toIp(~mask >>> 0), sub: "Used in Cisco ACLs" }, { k: "Addresses", v: total.toLocaleString(), sub: `${usable.toLocaleString()} usable hosts${pre <= 28 ? ". AWS reserves 5 in every subnet." : ""}` },
          { k: "Type", html: `<span class="pill ${kc}">${k}</span> <span class="dim">${u.esc(ksub)}</span>`, v: k },
          { k: "Binary", v: bin(n), sub: "Mask " + bin(mask) }
        ];
        let html = "";
        if (n !== net) rows.unshift({ k: "Note", v: `${ip} is a host inside ${toIp(net)}/${pre}`, copy: false });
        const sp = +o.split;
        if (sp > pre && sp <= 32) {
          const count = Math.pow(2, sp - pre), size = Math.pow(2, 32 - sp), show = Math.min(count, 64);
          html = `<h3 class="sub-h">${DP.icon("cidr")}${count.toLocaleString()} subnets of /${sp}${count > show ? `, first ${show} shown` : ""}</h3><div class="table-wrap"><table class="t"><thead><tr><th>#</th><th>Subnet</th><th>Hosts</th><th>Range</th></tr></thead><tbody>${Array.from({ length: show }, (_, i) => { const a = (net + i * size) >>> 0, b = (a + size - 1) >>> 0; return `<tr><td class="n">${i + 1}</td><td>${toIp(a)}/${sp}</td><td class="n">${(sp >= 31 ? size : size - 2).toLocaleString()}</td><td>${toIp(a)} – ${toIp(b)}</td></tr>`; }).join("")}</tbody></table></div>`;
        }
        return { rows, html, copy: `${toIp(net)}/${pre}` };
      }
    }
  });
})();
