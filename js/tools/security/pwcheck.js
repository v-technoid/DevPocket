/* Password strength checker: entropy plus the patterns attackers try first */
(function () {
  const u = DP.u;
  const COMMON = "123456 password 123456789 12345678 12345 qwerty 1234567 111111 123123 abc123 password1 1234 iloveyou 000000 qwerty123 1q2w3e4r admin welcome monkey dragon letmein sunshine princess football baseball master shadow login passw0rd starwars hello freedom whatever trustno1 superman batman 654321 666666 121212 696969 zaq12wsx asdfgh asdfghjkl qwertyuiop 1qaz2wsx changeme secret test test123 india india123 cricket krishna sachin ganesh saibaba omsairam chennai mumbai delhi bangalore hyderabad".split(" ");
  const WORDS = "love life god king queen star moon sun summer winter spring dog cat lion tiger angel baby honey sweet happy money rock music game super power magic dream secret blue red green black white pink gold silver india chennai mumbai kerala tamil cricket".split(" ");
  const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "1234567890", "abcdefghijklmnopqrstuvwxyz"];
  const LEET = { 4: "a", "@": "a", 3: "e", 1: "i", "!": "i", 0: "o", 5: "s", $: "s", 7: "t" };
  function crack(bits) { const s = Math.pow(2, bits) / 1e10 / 2; if (s < 1) return "instantly"; const U = [["centuries", 3153600000], ["years", 31536000], ["days", 86400], ["hours", 3600], ["minutes", 60], ["seconds", 1]]; for (const [n, v] of U) if (s >= v) { const x = s / v; return x > 1e6 ? "longer than the universe has existed" : "about " + (x >= 100 ? Math.round(x).toLocaleString() : x.toFixed(x < 10 ? 1 : 0)) + " " + n; } }
  DP.register({
    id: "password-check", cat: "security", icon: "pwcheck", name: "Password Checker", short: "password strength",
    desc: "See how strong a password really is: common lists, keyboard runs, years and look alike swaps all count.",
    keywords: "password strength checker test entropy weak strong crack time",
    explain: "<p>A password like <code>P@ssw0rd2024!</code> passes most “must have a symbol” rules but falls in seconds, because attackers try common words with letter swaps and years first.</p><p>This checks against those patterns, not just length and symbol rules, and estimates time to crack at 10 billion guesses a second (a fast offline attack). Your password never leaves this tab and is never saved to history.</p>",
    example: "P@ssw0rd2024!",
    transform: {
      input: { label: "Password", placeholder: "Type a password to test", size: "tiny", private: true },
      layout: "stack", outputLabel: "Strength",
      run(pw) {
        const L = Array.from(pw).length, low = pw.toLowerCase();
        let pool = 0; if (/[a-z]/.test(pw)) pool += 26; if (/[A-Z]/.test(pw)) pool += 26; if (/\d/.test(pw)) pool += 10; if (/[^a-zA-Z0-9]/.test(pw)) pool += 33; if (/[^\x00-\x7F]/.test(pw)) pool += 100;
        let bits = L * Math.log2(Math.max(pool, 1));
        const issues = [];
        const unleet = low.replace(/[4@3!105$7]/g, (c) => LEET[c] || c);
        const core = unleet.replace(/[\d!@#$%^&*._-]+$/, "").replace(/^[\d!@#$%^&*._-]+/, "");
        if (COMMON.includes(low) || COMMON.includes(unleet) || COMMON.includes(core)) { issues.push(["bad", "It is on lists of the most common passwords, even with the letter swaps."]); bits = Math.min(bits, 10); }
        const word = WORDS.concat(COMMON).find((w) => w.length >= 4 && unleet.includes(w));
        if (word && bits > 10) { issues.push(["warn", `Contains the common word “${word}”. Attackers try dictionary words first.`]); bits -= word.length * 2.5; }
        if (/(19|20)\d{2}/.test(pw)) { issues.push(["warn", "Contains a year. Years and birthdays are among the first things guessed."]); bits -= 6; }
        if (/(.)\1{2,}/.test(pw)) { issues.push(["warn", "Has a character repeated three or more times."]); bits -= 6; }
        const seq = ROWS.find((r) => { for (let i = 0; i + 4 <= low.length; i++) { const s = low.slice(i, i + 4); if (r.includes(s) || r.split("").reverse().join("").includes(s)) return true; } return false; });
        if (seq) { issues.push(["warn", "Has a keyboard or alphabet run like qwer or 1234."]); bits -= 8; }
        if (unleet !== low && word) issues.push(["info", "Swapping letters for look alikes (@ for a, 0 for o) adds almost nothing. Cracking tools try them automatically."]);
        if (/^[A-Z][a-z]+\d+[!@#$%]?$/.test(pw)) { issues.push(["warn", "Follows the very common shape: capital letter, word, numbers, symbol."]); bits -= 10; }
        if (L < 12) issues.push(["warn", `Only ${L} characters. Aim for at least 12, or 16 for important accounts.`]);
        bits = Math.max(0, bits);
        const [cls, label] = bits < 28 ? ["bad", "Very weak"] : bits < 40 ? ["bad", "Weak"] : bits < 60 ? ["warn", "Fair"] : bits < 80 ? ["ok", "Strong"] : ["ok", "Excellent"];
        if (!issues.length && bits >= 60) issues.push(["ok", "No common patterns found. Use it in a password manager so you never reuse it."]);
        return {
          rows: [
            { k: "Strength", html: `<span class="pill ${cls}">${label}</span><div class="meter ${cls}" style="--p:${Math.min(100, (bits / 100) * 100)}%;margin-top:8px"><i></i></div>`, v: "", copy: false },
            { k: "Entropy", v: `${Math.round(bits)} bits`, sub: "After taking away points for the patterns below", copy: false },
            { k: "Cracked in", v: crack(bits), sub: "Offline attack at 10 billion guesses a second", copy: false },
            { k: "Length", v: `${L} characters`, sub: [pool >= 26 && /[a-z]/.test(pw) && "lowercase", /[A-Z]/.test(pw) && "uppercase", /\d/.test(pw) && "digits", /[^a-zA-Z0-9]/.test(pw) && "symbols"].filter(Boolean).join(", "), copy: false }
          ],
          html: `<h3 class="sub-h">${DP.icon("pwcheck")}What I found</h3><div class="stack-msgs">${issues.map(([t, m]) => DP.ui.msg({ t, text: m })).join("")}</div>`,
          copy: label
        };
      }
    }
  });
})();
