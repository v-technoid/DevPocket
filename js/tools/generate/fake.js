/* Fake test data: users, orders, products and addresses as JSON, CSV or SQL */
(function () {
  const u = DP.u;
  const IN = {
    first: "Aarav Aditi Arjun Ananya Divya Ishaan Kavya Karthik Lakshmi Meera Nikhil Neha Pranav Priya Rahul Riya Rohan Sanjay Sara Shreya Siddharth Sneha Tara Varun Vikram Zoya Harini Gokul Fatima Joseph".split(" "),
    last: "Sharma Iyer Reddy Nair Patel Mehta Gupta Singh Khan Menon Rao Das Pillai Joshi Kumar Chopra Bose Fernandes Krishnan Subramanian".split(" "),
    cities: [["Chennai", "Tamil Nadu", "600"], ["Coimbatore", "Tamil Nadu", "641"], ["Bengaluru", "Karnataka", "560"], ["Mumbai", "Maharashtra", "400"], ["Pune", "Maharashtra", "411"], ["Hyderabad", "Telangana", "500"], ["Kochi", "Kerala", "682"], ["Delhi", "Delhi", "110"], ["Kolkata", "West Bengal", "700"], ["Jaipur", "Rajasthan", "302"], ["Ahmedabad", "Gujarat", "380"], ["Madurai", "Tamil Nadu", "625"]],
    streets: ["MG Road", "Anna Salai", "Brigade Road", "Park Street", "Linking Road", "Avinashi Road", "Banjara Hills Road 12", "FC Road", "Marine Drive", "Rajaji Nagar 4th Cross"]
  };
  const GL = {
    first: "Liam Olivia Noah Emma Mateo Sofia Lucas Mia Ethan Amara Kenji Yuki Omar Layla Lars Freya Diego Chloe Ivan Nadia".split(" "),
    last: "Smith Garcia Müller Rossi Kim Tanaka Silva Dubois Novak Okafor Andersen Kowalski Cohen Ali Nguyen".split(" "),
    cities: [["London", "England", "EC1"], ["Berlin", "Berlin", "101"], ["Austin", "Texas", "787"], ["Toronto", "Ontario", "M5V"], ["Sydney", "NSW", "200"], ["Tokyo", "Tokyo", "100"], ["Singapore", "Singapore", "018"], ["Lisbon", "Lisbon", "110"]],
    streets: ["High Street", "Main Street", "Oak Avenue", "King Street", "Harbour Road", "Elm Lane"]
  };
  const PRODUCTS = [["Mechanical keyboard", "Electronics", 4299], ["USB C hub", "Electronics", 1899], ["Noise cancelling earbuds", "Audio", 6499], ["Standing desk mat", "Office", 1299], ["Steel water bottle", "Home", 549], ["Cotton kurta", "Clothing", 999], ["Filter coffee set", "Kitchen", 1499], ["LED desk lamp", "Home", 1799], ["Laptop sleeve 14 inch", "Accessories", 899], ["Running shoes", "Sports", 3499], ["Notebook pack of 3", "Stationery", 299], ["Wireless mouse", "Electronics", 799]];
  const STATUS = ["placed", "paid", "packed", "shipped", "delivered", "cancelled", "refunded"];
  const rid = (p, n) => p + String(10 ** (n - 1) + u.rand(9 * 10 ** (n - 1)));
  const date = (days) => new Date(Date.now() - u.rand(days * 864e5)).toISOString();

  function person(L, idx) {
    const f = u.pick(L.first), l = u.pick(L.last), c = u.pick(L.cities);
    const mail = (f + "." + l).toLowerCase().normalize("NFKD").replace(/[^\w.]/g, "") + (u.rand(3) ? "" : u.rand(90) + 10) + "@" + u.pick(["example.com", "mail.test", "acme.dev"]);
    const phone = L === IN ? "+91 " + u.pick(["9", "8", "7", "6"]) + String(100000000 + u.rand(899999999)).slice(0, 4) + " " + String(10000 + u.rand(89999)) : "+1 555 " + String(100 + u.rand(899)) + " " + String(1000 + u.rand(8999));
    return { f, l, c, mail, phone, idx };
  }
  function rows(preset, n, L) {
    return Array.from({ length: n }, (_, i) => {
      const p = person(L, i);
      if (preset === "users") return { id: 1001 + i, name: p.f + " " + p.l, email: p.mail, phone: p.phone, city: p.c[0], signed_up: date(720).slice(0, 10), active: u.rand(5) > 0 };
      if (preset === "orders") { const pr = u.pick(PRODUCTS), q = 1 + u.rand(3); return { order_id: rid("ORD-", 6), customer: p.f + " " + p.l, item: pr[0], qty: q, amount: pr[2] * q, currency: L === IN ? "INR" : "USD", status: u.pick(STATUS), placed_at: date(90) }; }
      if (preset === "products") { const pr = PRODUCTS[i % PRODUCTS.length]; return { sku: pr[1].slice(0, 3).toUpperCase() + "-" + (100 + u.rand(900)), name: pr[0], category: pr[1], price: pr[2], stock: u.rand(400), rating: +(3 + Math.random() * 2).toFixed(1) }; }
      return { name: p.f + " " + p.l, street: (1 + u.rand(220)) + ", " + u.pick(L.streets), city: p.c[0], state: p.c[1], postcode: L === IN ? p.c[2] + String(u.rand(1000)).padStart(3, "0") : p.c[2] + " " + (1 + u.rand(9)), country: L === IN ? "India" : "" };
    });
  }
  const sqlVal = (v) => (v == null ? "NULL" : typeof v === "number" ? v : typeof v === "boolean" ? (v ? "TRUE" : "FALSE") : "'" + String(v).replace(/'/g, "''") + "'");
  const csvVal = (v) => { const s = String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

  DP.register({
    id: "fake-data", cat: "generate", icon: "fake", name: "Fake Data", short: "test data",
    desc: "Generate realistic users, orders, products or addresses as JSON, CSV or SQL inserts for testing.",
    keywords: "fake mock test data seed users orders json csv sql generator faker",
    explain: "<p>Tests, demos and screenshots need data that looks real but is not anyone's personal information.</p><p>Pick a preset and a format. Indian data uses real city names, PIN code prefixes and +91 numbers, so forms and validation behave like they will in production. All names and emails are made up and use test domains.</p>",
    example: { opts: { preset: "users", count: 8, fmt: "json" } },
    transform: {
      input: false, generate: "Generate", outputLabel: "Data",
      options: [
        { id: "preset", type: "select", label: "Data", choices: [["users", "Users"], ["orders", "Orders"], ["products", "Products"], ["addresses", "Addresses"]], value: "users" },
        { id: "count", type: "number", label: "Rows", value: 8, min: 1, max: 500 },
        { id: "fmt", type: "seg", label: "Format", choices: [["json", "JSON"], ["csv", "CSV"], ["sql", "SQL"]], value: "json" },
        { id: "loc", type: "seg", label: "Region", choices: [["in", "India"], ["gl", "Global"]], value: "in" }
      ],
      run(_, o) {
        const data = rows(o.preset, u.clamp(+o.count || 1, 1, 500), o.loc === "in" ? IN : GL);
        if (o.loc !== "in" && o.preset === "addresses") data.forEach((d) => delete d.country);
        const keys = Object.keys(data[0]);
        let out;
        if (o.fmt === "json") out = JSON.stringify(data, null, 2);
        else if (o.fmt === "csv") out = [keys.join(",")].concat(data.map((r) => keys.map((k) => csvVal(r[k])).join(","))).join("\n");
        else out = `INSERT INTO ${o.preset} (${keys.join(", ")}) VALUES\n` + data.map((r) => "  (" + keys.map((k) => sqlVal(r[k])).join(", ") + ")").join(",\n") + ";";
        return { out, lang: o.fmt === "json" ? "json" : "text", meta: `${data.length} rows · ${keys.length} fields` };
      }
    }
  });
})();
