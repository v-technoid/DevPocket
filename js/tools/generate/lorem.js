/* Lorem ipsum and readable English placeholder text */
(function () {
  const LATIN = "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum curabitur pretium tincidunt lacus nunc pulvinar sapien vitae mauris cras fermentum odio eu feugiat viverra accumsan".split(" ");
  const EN = "the team ships small changes every day so customers get fixes quickly and nobody waits for a big release our app keeps working when the network drops because every page is saved on the device first each order shows its status clearly and a short note explains what happens next settings are grouped by task so people find what they need without reading a manual the dashboard loads in under a second even on an older phone".split(" ");
  const DP_ = window.DP, u = DP_.u;
  function sentence(words) {
    const n = 7 + u.rand(9), w = [];
    for (let i = 0; i < n; i++) w.push(u.pick(words));
    if (n > 9) w[3 + u.rand(n - 6)] += ",";
    return u.cap(w.join(" ")) + ".";
  }
  const para = (words) => Array.from({ length: 3 + u.rand(4) }, () => sentence(words)).join(" ");
  DP.register({
    id: "lorem", cat: "generate", icon: "lorem", name: "Lorem Ipsum", short: "placeholder text",
    desc: "Generate placeholder paragraphs, sentences or words, in classic Latin or readable English.",
    keywords: "lorem ipsum placeholder dummy text filler paragraphs mockup",
    explain: "<p>Lorem ipsum is scrambled Latin used as placeholder text in designs and prototypes, so people judge the layout instead of reading the words.</p><p>Choose <b>Readable English</b> when you test real reading flow, line length or translations, since Latin hides how long real sentences feel.</p>",
    example: { opts: { unit: "p", count: 3 } },
    transform: {
      input: false, generate: "Generate", outputLabel: "Text",
      options: [
        { id: "unit", type: "seg", label: "Make", choices: [["p", "Paragraphs"], ["s", "Sentences"], ["w", "Words"]], value: "p" },
        { id: "count", type: "number", label: "How many", value: 3, min: 1, max: 200 },
        { id: "lang", type: "select", label: "Style", choices: [["latin", "Classic Latin"], ["en", "Readable English"]], value: "latin" },
        { id: "start", type: "check", label: "Start with Lorem ipsum", value: true },
        { id: "html", type: "check", label: "Wrap in <p> tags", value: false }
      ],
      run(_, o) {
        const words = o.lang === "en" ? EN : LATIN, n = u.clamp(+o.count || 1, 1, 200);
        let parts;
        if (o.unit === "w") parts = [Array.from({ length: n }, () => u.pick(words)).join(" ")];
        else if (o.unit === "s") parts = [Array.from({ length: n }, () => sentence(words)).join(" ")];
        else parts = Array.from({ length: n }, () => para(words));
        if (o.start && o.lang === "latin") parts[0] = "Lorem ipsum dolor sit amet, " + parts[0].charAt(0).toLowerCase() + parts[0].slice(1);
        const out = o.html ? parts.map((p) => `<p>${p}</p>`).join("\n") : parts.join("\n\n");
        const wc = out.replace(/<[^>]+>/g, "").split(/\s+/).filter(Boolean).length;
        return { out, meta: `${wc} words · ${out.length.toLocaleString()} characters` };
      }
    }
  });
})();
