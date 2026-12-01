/* Mock JSON from a template with {{placeholders}} */
(function () {
  const u = DP.u;
  const FIRST = "Aarav Aditi Arjun Ananya Divya Ishaan Kavya Karthik Lakshmi Meera Nikhil Neha Pranav Priya Rahul Riya Rohan Sanjay Sara Shreya Tara Varun Vikram Zoya Liam Olivia Noah Emma Kenji Amara".split(" ");
  const LAST = "Sharma Iyer Reddy Nair Patel Mehta Gupta Singh Khan Menon Rao Das Pillai Joshi Kumar Smith Garcia Tanaka Okafor Silva".split(" ");
  const CITY = "Chennai Coimbatore Bengaluru Mumbai Pune Hyderabad Kochi Delhi Kolkata Jaipur London Berlin Singapore Tokyo Toronto".split(" ");
  const WORD = "orbit maple comet harbor pixel signal ember quartz delta nova river cedar falcon lotus summit".split(" ");
  const COMP = "Acme Globex Initech Umbrella Stark Wayne Hooli Vandelay Zenith Nimbus".split(" ");
  const LOREM = "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore".split(" ");
  const SAMPLE = JSON.stringify({ id: "{{uuid}}", index: "{{index}}", name: "{{name}}", email: "{{email}}", age: "{{int 18 65}}", city: "{{city}}", company: "{{company}}", active: "{{bool}}", plan: "{{pick free|pro|team}}", balance: "{{float 0 9999 2}}", joined: "{{date 2023-01-01 2026-10-01}}", bio: "{{lorem 8}}", tags: ["{{word}}", "{{word}}"] }, null, 2);
  const TOKENS = [["{{uuid}}", "Random UUID"], ["{{index}}", "Position in the list, from 1"], ["{{name}}", "Full name"], ["{{first}} {{last}}", "First and last name"], ["{{email}}", "Email from the name"], ["{{int 1 100}}", "Whole number in a range"], ["{{float 0 1 2}}", "Decimal, with digits"], ["{{bool}}", "true or false"], ["{{pick a|b|c}}", "One of the options"], ["{{date 2024-01-01 2026-12-31}}", "ISO date in a range"], ["{{datetime}}", "Timestamp in the last year"], ["{{city}}", "City"], ["{{company}}", "Company"], ["{{phone}}", "Indian mobile number"], ["{{word}}", "One word"], ["{{lorem 10}}", "Filler words"], ["{{hex 8}}", "Hex string"], ["{{ip}}", "IPv4 address"]];
  function render(tpl, i, ctx) {
    const one = (expr) => {
      const [fn, ...a] = expr.trim().split(/\s+/);
      switch (fn) {
        case "uuid": return crypto.randomUUID ? crypto.randomUUID() : u.toHex(crypto.getRandomValues(new Uint8Array(16)));
        case "index": return i + 1;
        case "first": return ctx.first; case "last": return ctx.last; case "name": return ctx.first + " " + ctx.last;
        case "email": return (ctx.first + "." + ctx.last).toLowerCase() + "@example.com";
        case "int": { const lo = +a[0] || 0, hi = a[1] != null ? +a[1] : 100; return lo + u.rand(hi - lo + 1); }
        case "float": { const lo = +a[0] || 0, hi = a[1] != null ? +a[1] : 1, d = a[2] != null ? +a[2] : 2; return +(lo + Math.random() * (hi - lo)).toFixed(d); }
        case "bool": return u.rand(2) === 1;
        case "pick": return u.pick(a.join(" ").split("|"));
        case "date": { const lo = Date.parse(a[0] || "2024-01-01"), hi = Date.parse(a[1] || "2026-12-31"); return new Date(lo + Math.random() * (hi - lo)).toISOString().slice(0, 10); }
        case "datetime": return new Date(Date.now() - Math.random() * 31536e6).toISOString();
        case "city": return u.pick(CITY); case "company": return u.pick(COMP) + " " + u.pick(["Labs", "Systems", "Pvt Ltd", "Inc", "Tech"]);
        case "phone": return "+91 " + (6 + u.rand(4)) + String(1e8 + u.rand(9e8)).slice(0, 4) + " " + String(1e4 + u.rand(9e4));
        case "word": return u.pick(WORD);
        case "lorem": return Array.from({ length: +a[0] || 6 }, () => u.pick(LOREM)).join(" ");
        case "hex": return u.toHex(crypto.getRandomValues(new Uint8Array(Math.ceil((+a[0] || 8) / 2)))).slice(0, +a[0] || 8);
        case "ip": return [10 + u.rand(200), u.rand(256), u.rand(256), 1 + u.rand(254)].join(".");
      }
      throw new Error(`Unknown placeholder {{${expr}}}`);
    };
    const walk = (v) => {
      if (Array.isArray(v)) return v.map(walk);
      if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
      if (typeof v === "string") { const whole = /^\{\{([^}]+)\}\}$/.exec(v); if (whole) return one(whole[1]); return v.replace(/\{\{([^}]+)\}\}/g, (m, e) => String(one(e))); }
      return v;
    };
    return walk(tpl);
  }
  DP.register({
    id: "mock-json", cat: "generate", icon: "mockjson", name: "Mock JSON", short: "mock API data",
    desc: "Write a JSON template with {{placeholders}} and get as many realistic records as you need for mocks and tests.",
    keywords: "mock json api data template fake generator placeholder seed fixture",
    explain: "<p>Frontend work often starts before the API exists. Write the shape of one record, put placeholders where values change, and get a full list to use in a mock server, a test fixture or a seed file.</p><p>A placeholder that fills a whole value, like <code>\"{{int 1 9}}\"</code>, becomes a real number or boolean, not a string. Names and emails in one record match each other.</p>",
    example: { input: SAMPLE, opts: { count: 3 } },
    transform: {
      input: { label: "Template", placeholder: '{"id": "{{uuid}}", "name": "{{name}}"}', drop: "text" },
      outputLabel: "Records",
      options: [{ id: "count", type: "number", label: "Records", value: 5, min: 1, max: 1000 }, { id: "wrap", type: "check", label: "Always return a list", value: true }],
      run(src, o) {
        let tpl; try { tpl = JSON.parse(src); } catch (e) { return { msg: { t: "bad", text: "The template must be valid JSON. Put placeholders inside strings, like \"{{name}}\"." } }; }
        try {
          const n = u.clamp(+o.count || 1, 1, 1000);
          const list = Array.from({ length: n }, (_, i) => render(tpl, i, { first: u.pick(FIRST), last: u.pick(LAST) }));
          const v = n === 1 && !o.wrap ? list[0] : list;
          return { out: JSON.stringify(v, null, 2), lang: "json", meta: n + " records", html: `<h3 class="sub-h">${DP.icon("mockjson")}Placeholders you can use</h3><div class="table-wrap"><table class="t"><tbody>${TOKENS.map(([t, d]) => `<tr><td>${u.esc(t)}</td><td class="wrap">${u.esc(d)}</td></tr>`).join("")}</tbody></table></div>` };
        } catch (e) { return { msg: { t: "bad", text: e.message + "." } }; }
      }
    }
  });
})();
