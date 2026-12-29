(() => {
  const AGENTGUARD_ORIGIN = "https://agentguard.pulauberapi.workers.dev";
  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 2200);
  }

  // Category filter buttons
  const filterButtons = document.querySelectorAll(".filter-btn");
  const cards = document.querySelectorAll(".service-card");
  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const cat = btn.dataset.filter || "all";
      filterButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      cards.forEach((card) => {
        card.hidden = cat !== "all" && card.dataset.category !== cat;
      });
    });
  });

  // Copy-to-clipboard buttons
  document.addEventListener("click", async (ev) => {
    const btn = ev.target.closest("[data-copy]");
    if (!btn) return;
    const text = btn.getAttribute("data-copy") || "";
    try {
      await navigator.clipboard.writeText(text);
      showToast("Copied to clipboard");
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      showToast("Copied to clipboard");
    }
  });

  // Live portfolio KPI hydration (fails silently to verified defaults)
  async function hydrateLiveKpis() {
    try {
      const [benchRes, repRes] = await Promise.all([
        fetch(`${AGENTGUARD_ORIGIN}/benchmark.json`),
        fetch(`${AGENTGUARD_ORIGIN}/report.json`),
      ]);
      if (benchRes.ok) {
        const b = await benchRes.json();
        const f1 = b?.metrics?.hybrid?.f1;
        const auc = b?.metrics?.studentRocAuc;
        const f1El = document.getElementById("kpi-f1");
        const aucEl = document.getElementById("kpi-auc");
        if (typeof f1 === "number" && f1El) f1El.textContent = f1.toFixed(4);
        if (typeof auc === "number" && aucEl) aucEl.textContent = auc.toFixed(4);
      }
      if (repRes.ok) {
        const r = await repRes.json();
        const radarEl = document.getElementById("kpi-radar");
        const medEl = document.getElementById("kpi-median");
        if (typeof r?.totalIndexed === "number" && radarEl) {
          radarEl.textContent = `${r.totalIndexed}`;
        }
        if (typeof r?.priceStats?.medianUsd === "number" && medEl) {
          medEl.textContent = `$${r.priceStats.medianUsd.toFixed(2)}`;
        }
      }
    } catch {
      // Keep static fallback KPIs
    }
  }
  hydrateLiveKpis();

  // Live free AgentGuard MCP scanner demo
  const runBtn = document.getElementById("run-demo-btn");
  const inputEl = document.getElementById("demo-input");
  const outEl = document.getElementById("demo-output");
  if (runBtn && inputEl && outEl) {
    runBtn.addEventListener("click", async () => {
      outEl.hidden = false;
      outEl.textContent = "Scanning via AgentGuard v0.7.4 (Hybrid ML)…";
      runBtn.disabled = true;
      try {
        const payload = JSON.parse(inputEl.value);
        const res = await fetch(`${AGENTGUARD_ORIGIN}/demo/scan-mcp`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        outEl.textContent = JSON.stringify(data, null, 2);
      } catch (err) {
        outEl.textContent = `Error: ${err instanceof Error ? err.message : String(err)}`;
      } finally {
        runBtn.disabled = false;
      }
    });
  }
})();
