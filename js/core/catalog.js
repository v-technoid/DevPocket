/* Categories, in the order they appear in the sidebar and on the home page.
   Tools register into these by id from their own files under js/tools/<category>/. */
(function () {
  DP.category({ id: "format",    name: "Format & Convert", icon: "cat-format",    blurb: "Make data readable and switch formats" });
  DP.category({ id: "encode",    name: "Encode & Decode",  icon: "cat-encode",    blurb: "Base64, URLs, tokens and escapes" });
  DP.category({ id: "security",  name: "Security",         icon: "cat-security",  blurb: "Encrypt, sign, verify and audit secrets" });
  DP.category({ id: "generate",  name: "Generate",         icon: "cat-generate",  blurb: "IDs, passwords, hashes and test data" });
  DP.category({ id: "time",      name: "Time & Date",      icon: "cat-time",      blurb: "Timestamps, zones and schedules" });
  DP.category({ id: "text",      name: "Text",             icon: "cat-text",      blurb: "Compare, search, clean and count" });
  DP.category({ id: "design",    name: "Design & Frontend", icon: "cat-design",   blurb: "Colours, shadows, units and ratios" });
  DP.category({ id: "network",   name: "Network & System", icon: "cat-network",   blurb: "IPs, permissions, numbers and versions" });
  DP.category({ id: "reference", name: "Reference",        icon: "cat-reference", blurb: "Cheat sheets for the commands you forget" });
})();
