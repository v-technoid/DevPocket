/* Port number reference for common services and dev servers */
(function () {
  const u = DP.u, $ = u.$;
  const P = [
    ["Web and mail", [[20, "FTP data", "TCP"], [21, "FTP control", "TCP", "Unencrypted. Prefer SFTP"], [22, "SSH, SFTP, SCP", "TCP"], [23, "Telnet", "TCP", "Unencrypted. Never expose it"], [25, "SMTP mail relay", "TCP", "Often blocked by cloud providers"], [53, "DNS", "TCP and UDP"], [67, "DHCP server", "UDP"], [80, "HTTP", "TCP"], [110, "POP3", "TCP"], [123, "NTP time sync", "UDP"], [143, "IMAP", "TCP"], [443, "HTTPS, HTTP/3 over QUIC", "TCP and UDP"], [465, "SMTP over TLS", "TCP"], [587, "SMTP submission", "TCP", "Use this to send mail from apps"], [993, "IMAP over TLS", "TCP"], [995, "POP3 over TLS", "TCP"]]],
    ["Databases and caches", [[1433, "Microsoft SQL Server", "TCP"], [1521, "Oracle Database", "TCP"], [3306, "MySQL, MariaDB", "TCP"], [5432, "PostgreSQL", "TCP"], [6379, "Redis", "TCP", "Never expose without a password"], [9042, "Cassandra", "TCP"], [9200, "Elasticsearch, OpenSearch HTTP", "TCP"], [11211, "Memcached", "TCP"], [27017, "MongoDB", "TCP"], [26257, "CockroachDB", "TCP"], [8086, "InfluxDB", "TCP"]]],
    ["Messaging and streaming", [[1883, "MQTT", "TCP"], [8883, "MQTT over TLS", "TCP"], [4222, "NATS", "TCP"], [5672, "RabbitMQ AMQP", "TCP"], [15672, "RabbitMQ management UI", "TCP"], [9092, "Kafka", "TCP"], [2181, "ZooKeeper", "TCP"]]],
    ["Dev servers", [[3000, "Node, React, Next.js, Rails, Grafana", "TCP"], [4200, "Angular CLI", "TCP"], [5000, "Flask, .NET, macOS AirPlay", "TCP", "macOS uses 5000 for AirPlay Receiver"], [5173, "Vite", "TCP"], [8000, "Django, Python http.server", "TCP"], [8080, "Tomcat, Spring Boot, proxies", "TCP"], [8081, "Metro (React Native)", "TCP"], [8888, "Jupyter Notebook", "TCP"], [9000, "PHP-FPM, SonarQube, MinIO", "TCP"], [4000, "Phoenix, Jekyll, GraphQL servers", "TCP"], [1313, "Hugo", "TCP"], [6006, "Storybook", "TCP"]]],
    ["Infrastructure and ops", [[2375, "Docker API, no TLS", "TCP", "Gives full control of the host. Never expose"], [2376, "Docker API with TLS", "TCP"], [2379, "etcd client", "TCP"], [6443, "Kubernetes API server", "TCP"], [10250, "Kubelet API", "TCP"], [30000, "Kubernetes NodePort range starts", "TCP", "30000 to 32767"], [8500, "Consul", "TCP"], [8200, "Vault", "TCP"], [9090, "Prometheus", "TCP"], [9100, "Prometheus node exporter", "TCP"], [5601, "Kibana", "TCP"], [4317, "OpenTelemetry gRPC", "TCP"], [4318, "OpenTelemetry HTTP", "TCP"], [16686, "Jaeger UI", "TCP"]]],
    ["Remote access and files", [[3389, "Windows Remote Desktop", "TCP and UDP"], [5900, "VNC", "TCP"], [445, "SMB file sharing", "TCP", "Never expose to the internet"], [139, "NetBIOS", "TCP"], [2049, "NFS", "TCP"], [873, "rsync", "TCP"], [51820, "WireGuard", "UDP"], [1194, "OpenVPN", "UDP"], [500, "IPsec IKE", "UDP"], [161, "SNMP", "UDP"], [514, "Syslog", "UDP"], [41641, "Tailscale", "UDP"]]]
  ];
  DP.register({
    id: "ports", cat: "network", icon: "ports", name: "Port Numbers", short: "port numbers",
    desc: "Look up which service uses a port, from databases and message queues to dev servers and Kubernetes.",
    keywords: "port number tcp udp service 5432 6379 3000 8080 firewall well known",
    explain: "<p>A port number picks which program on a machine receives the traffic. Knowing the common ones helps you read firewall rules, security group settings, <code>docker ps</code> output and <code>lsof</code> results.</p><p>Search by number or by name. Ports marked with a warning should never be open to the internet, because bots scan for them all day.</p>",
    example: "",
    mount(body, api) {
      body.innerHTML = `<div class="toolbar"><label class="mini-search wide" for="ptQ">${DP.icon("search")}<input id="ptQ" type="search" placeholder="Search 5432, redis, vite…" autocomplete="off"></label></div><div class="cheat" data-list></div>`;
      const q = $("#ptQ", body); let first = "";
      function run() {
        const s = q.value.trim().toLowerCase(); first = ""; let html = "";
        P.forEach(([sec, list]) => {
          const items = list.filter(([n, name, proto, note]) => !s || String(n).startsWith(s) || (name + " " + (note || "") + " " + sec).toLowerCase().includes(s));
          if (!items.length) return; if (!first) first = items[0][0] + " " + items[0][1];
          html += `<section class="cheat-sec"><h3>${sec}<span class="count">${items.length}</span></h3>${items.map(([n, name, proto, note]) => `<div class="cheat-row port-row"><code class="cmd port-n">${n}</code><span class="what"><b>${u.esc(name)}</b> <span class="dim">· ${proto}</span>${note ? `<br><span class="${/[Nn]ever/.test(note) ? "warn-t" : "dim"}">${u.esc(note)}</span>` : ""}</span><button type="button" class="copy" data-t="${n}" aria-label="Copy ${n}" title="Copy">${DP.icon("copy")}</button></div>`).join("")}</section>`;
        });
        $("[data-list]", body).innerHTML = html || '<div class="empty">Not in the list. Ports from 49152 to 65535 are temporary ports picked by the operating system.</div>';
        u.$$("[data-t]", body).forEach((b) => b.addEventListener("click", () => u.copy(b.dataset.t, b)));
      }
      q.addEventListener("input", () => { run(); if (q.value.length > 1) api.remember(q.value); });
      return { run, copy: () => first, get: () => q.value, set: (v) => { q.value = v ? String(v) : ""; run(); }, focus: () => q.focus(), clear: () => { q.value = ""; run(); } };
    }
  });
})();
