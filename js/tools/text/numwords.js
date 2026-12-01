/* Number to words, with Indian (lakh, crore) and international systems */
(function () {
  const ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
  const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
  const two = (n) => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? "-" + ONES[n % 10] : ""));
  const three = (n) => (n >= 100 ? ONES[Math.floor(n / 100)] + " hundred" + (n % 100 ? " and " + two(n % 100) : "") : two(n));
  function indian(n) {
    if (n === 0n) return "zero";
    const parts = []; const crore = n / 10000000n; n %= 10000000n;
    if (crore) parts.push((crore >= 100n ? indian(crore) : two(Number(crore))) + " crore");
    const lakh = Number(n / 100000n); n %= 100000n; if (lakh) parts.push(two(lakh) + " lakh");
    const th = Number(n / 1000n); n %= 1000n; if (th) parts.push(two(th) + " thousand");
    if (n) parts.push(three(Number(n)));
    return parts.join(" ");
  }
  function intl(n) {
    if (n === 0n) return "zero";
    const S = ["", "thousand", "million", "billion", "trillion", "quadrillion", "quintillion"]; const parts = []; let i = 0;
    while (n > 0n) { const c = Number(n % 1000n); if (c) parts.unshift(three(c) + (S[i] ? " " + S[i] : "")); n /= 1000n; i++; }
    return parts.join(" ");
  }
  const groupIn = (s) => { const l = s.slice(-3), r = s.slice(0, -3); return r ? r.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + l : l; };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  DP.register({
    id: "number-words", cat: "text", icon: "numwords", name: "Number to Words", short: "numbers in words",
    desc: "Spell out numbers and amounts in words, in Indian lakh and crore or international style, ready for cheques and invoices.",
    keywords: "number to words amount in words rupees lakh crore cheque invoice spell",
    explain: "<p>Invoices, cheques and legal documents need amounts written in words, like <i>Rupees Twelve Lakh Thirty-Four Thousand Five Hundred and Sixty-Seven Only</i>.</p><p>Indian style groups by thousand, lakh (1,00,000) and crore (1,00,00,000). International style uses thousand, million and billion. Decimals become paise or cents in currency mode.</p>",
    example: { input: "1234567.50", opts: { sys: "in", cur: "inr" } },
    transform: {
      input: { label: "Number", placeholder: "1234567.50", size: "tiny" },
      layout: "stack", outputLabel: "In words",
      options: [
        { id: "sys", type: "seg", label: "System", choices: [["in", "Indian"], ["intl", "International"]], value: "in" },
        { id: "cur", type: "select", label: "Currency", choices: [["none", "Plain number"], ["inr", "Rupees and paise"], ["usd", "Dollars and cents"], ["eur", "Euros and cents"]], value: "inr" }
      ],
      run(src, o) {
        const s = src.replace(/[,\s₹$€]/g, "");
        const m = /^(-)?(\d+)(?:\.(\d+))?$/.exec(s);
        if (!m) return { msg: { t: "bad", text: "Type a number like 1234567.50." } };
        if (m[2].length > 21) return { msg: { t: "bad", text: "That number is too long to spell out." } };
        const whole = BigInt(m[2]), say = o.sys === "in" ? indian : intl;
        const C = { inr: ["rupee", "rupees", "paisa", "paise"], usd: ["dollar", "dollars", "cent", "cents"], eur: ["euro", "euros", "cent", "cents"] }[o.cur];
        let words;
        if (C) {
          const frac = m[3] ? Math.round(+("0." + m[3]) * 100) : 0;
          words = (o.cur === "inr" ? "Rupees " + cap(say(whole)) : cap(say(whole)) + " " + (whole === 1n ? C[0] : C[1])) + (frac ? " and " + two(frac) + " " + (frac === 1 ? C[2] : C[3]) : "") + " only";
        } else words = cap(say(whole)) + (m[3] ? " point " + m[3].split("").map((d) => ONES[+d] || "zero").join(" ") : "");
        if (m[1]) words = "Minus " + words.charAt(0).toLowerCase() + words.slice(1);
        const title = words.replace(/\b([a-z])/g, (c) => c.toUpperCase()).replace(/\bAnd\b/g, "and");
        return {
          rows: [
            { k: "In words", v: words }, { k: "Title Case", v: title, sub: "The style used on cheques" }, { k: "UPPER CASE", v: words.toUpperCase() },
            { k: "Indian digits", v: (m[1] || "") + groupIn(m[2]) + (m[3] ? "." + m[3] : "") }, { k: "International", v: (m[1] || "") + m[2].replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (m[3] ? "." + m[3] : "") }
          ]
        };
      }
    }
  });
})();
