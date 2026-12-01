/* .gitignore builder from common stacks and editors */
(function () {
  const T = {
    secrets: ["Secrets", "# Secrets and local config\n.env\n.env.*\n!.env.example\n*.pem\n*.key\nsecrets.json"],
    node: ["Node", "# Node\nnode_modules/\nnpm-debug.log*\nyarn-debug.log*\nyarn-error.log*\npnpm-debug.log*\n.npm/\n.yarn/cache\ndist/\nbuild/\ncoverage/\n.next/\n.nuxt/\n.turbo/\n.parcel-cache/\n*.tsbuildinfo"],
    python: ["Python", "# Python\n__pycache__/\n*.py[cod]\n*.egg-info/\n.venv/\nvenv/\nenv/\n.pytest_cache/\n.mypy_cache/\n.ruff_cache/\n.coverage\nhtmlcov/\ndist/\nbuild/\n.ipynb_checkpoints/"],
    java: ["Java", "# Java\n*.class\n*.jar\n*.war\ntarget/\nbuild/\n.gradle/\nout/\nhs_err_pid*"],
    go: ["Go", "# Go\n/bin/\n*.exe\n*.test\n*.out\nvendor/\ngo.work"],
    rust: ["Rust", "# Rust\n/target/\n**/*.rs.bk"],
    android: ["Android", "# Android\n*.apk\n*.aab\n.gradle/\nlocal.properties\n/build/\n/captures\n.externalNativeBuild/\n.cxx/"],
    flutter: ["Flutter", "# Flutter\n.dart_tool/\n.flutter-plugins\n.flutter-plugins-dependencies\n.packages\n.pub-cache/\n.pub/\n/build/"],
    terraform: ["Terraform", "# Terraform\n.terraform/\n*.tfstate\n*.tfstate.*\ncrash.log\n*.tfvars\n.terraform.lock.hcl"],
    macos: ["macOS", "# macOS\n.DS_Store\n.AppleDouble\n.LSOverride\n._*"],
    windows: ["Windows", "# Windows\nThumbs.db\nehthumbs.db\nDesktop.ini\n$RECYCLE.BIN/"],
    linux: ["Linux", "# Linux\n*~\n.directory\n.Trash-*"],
    vscode: ["VS Code", "# VS Code\n.vscode/*\n!.vscode/settings.json\n!.vscode/extensions.json\n!.vscode/launch.json"],
    jetbrains: ["JetBrains", "# JetBrains IDEs\n.idea/\n*.iml\n*.iws"],
    logs: ["Logs and temp", "# Logs and temp files\nlogs/\n*.log\ntmp/\n*.tmp\n*.swp"]
  };
  DP.register({
    id: "gitignore", cat: "generate", icon: "gitignore", name: ".gitignore Builder", short: ".gitignore files",
    desc: "Tick your stack, OS and editor to build a clean .gitignore, with secrets kept out of git by default.",
    keywords: "gitignore git ignore node python java template",
    explain: "<p>A <code>.gitignore</code> file tells git which files never to commit, like <code>node_modules</code>, build output, editor settings and secret <code>.env</code> files.</p><p>Tick everything your project uses. The <b>Secrets</b> block is on by default because leaked API keys in git history are one of the most common security mistakes.</p>",
    example: { opts: { secrets: true, node: true, macos: true, vscode: true, logs: true } },
    transform: {
      input: false, outputLabel: ".gitignore",
      options: Object.keys(T).map((k) => ({ id: k, type: "check", label: T[k][0], value: ["secrets", "node", "macos", "vscode", "logs"].includes(k) })),
      run(_, o) {
        const picked = Object.keys(T).filter((k) => o[k]);
        if (!picked.length) return { msg: { t: "info", text: "Tick at least one item above." } };
        const out = picked.map((k) => T[k][1]).join("\n\n") + "\n";
        return { out, meta: picked.length + " sections · " + out.split("\n").filter((l) => l && !l.startsWith("#")).length + " rules" };
      }
    }
  });
})();
