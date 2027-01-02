(() => {
  const AGENTGUARD_ORIGIN = "https://guard.digitalfuture.app";
  const SIGNALFEED_ORIGIN = "https://signals.digitalfuture.app";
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
      outEl.textContent = "Scanning via AgentGuard v0.8.0 (Hybrid ML v1.2)…";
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
  // Live free SignalFeed Ed25519 Proof Verifier (local WebCrypto + server check)
  function sfSortDeep(v) {
    if (Array.isArray(v)) return v.map(sfSortDeep);
    if (v && typeof v === "object") {
      const out = {};
      for (const k of Object.keys(v).sort()) {
        if (v[k] !== undefined) out[k] = sfSortDeep(v[k]);
      }
      return out;
    }
    return v;
  }

  function sfB64UrlToBytes(b64url) {
    const padded = b64url.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((b64url.length + 3) % 4);
    const bin = atob(padded);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function sfSha256Hex(bytes) {
    const buf = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  async function hydrateSignalFeedStats() {
    const el = document.getElementById("sf-live-stats");
    if (!el) return;
    try {
      const res = await fetch(`${SIGNALFEED_ORIGIN}/v1/track-record`);
      if (!res.ok) return;
      const tr = await res.json();
      const st = tr.stats || {};
      const openCount = Array.isArray(tr.openCommitments) ? tr.openCommitments.length : 0;
      const posCount = tr.latestPortfolioCommitment?.positionCount ?? 0;
      el.textContent = `${st.totalTrades} total trades (${st.backfillImportedTrades} historical backfill + ${st.liveCommittedTrades} live_committed) · Return ${st.cumulativeReturnPct >= 0 ? "+" : ""}${st.cumulativeReturnPct}% · Sharpe ${st.sharpeRatio} · ${openCount} blinded open · ${posCount}-position portfolio`;
    } catch {
      el.textContent = "2,859+ trades (2,858 historical backfill + live_committed forward) · Ed25519 commit-then-reveal";
    }
  }
  hydrateSignalFeedStats();

  const sfBtn = document.getElementById("run-sf-verify-btn");
  const sfOut = document.getElementById("sf-verify-output");
  if (sfBtn && sfOut) {
    sfBtn.addEventListener("click", async () => {
      sfOut.hidden = false;
      sfOut.textContent = "Fetching JWKS, track record & verifying Ed25519 proofs locally…";
      sfBtn.disabled = true;
      try {
        const [jwksRes, trRes] = await Promise.all([
          fetch(`${SIGNALFEED_ORIGIN}/.well-known/jwks.json`),
          fetch(`${SIGNALFEED_ORIGIN}/v1/track-record`),
        ]);
        const jwks = await jwksRes.json();
        const tr = await trRes.json();
        const closed = Array.isArray(tr.recentClosed) ? tr.recentClosed : [];
        const target = closed.find((x) => x.verifiedMode === "live_committed") || closed[0];
        const openFirst = Array.isArray(tr.openCommitments) ? tr.openCommitments[0] : null;
        if (!target) throw new Error("No closed trade found");

        const [closedVerRes, openVerRes] = await Promise.all([
          fetch(`${SIGNALFEED_ORIGIN}/v1/verify/${encodeURIComponent(target.signalId)}`),
          openFirst ? fetch(`${SIGNALFEED_ORIGIN}/v1/verify/${encodeURIComponent(openFirst.signalId)}`) : Promise.resolve(null),
        ]);
        const closedVer = await closedVerRes.json();
        const openVer = openVerRes ? await openVerRes.json() : null;

        let localWebCrypto = { supported: false };
        try {
          const jwk = jwks.keys?.[0];
          const pubKey = await crypto.subtle.importKey(
            "jwk",
            { kty: "OKP", crv: "Ed25519", x: jwk.x, ext: true },
            { name: "Ed25519" },
            true,
            ["verify"]
          );
          const openPayload = {
            type: "signalfeed.open.v1",
            signalId: target.signalId,
            strategyId: target.strategyId,
            symbol: target.symbol,
            timeframe: target.timeframe,
            side: target.side,
            entryPrice: target.entryPrice,
            stopLoss: target.stopLoss ?? null,
            takeProfit: target.takeProfit ?? null,
            confidence: target.confidence ?? null,
            weightPct: target.weightPct ?? 100,
            leverage: target.leverage ?? 1,
            riskPct: target.riskPct ?? null,
            horizon: target.horizon ?? null,
            feeBps: target.feeBps,
            openedAt: target.openedAt,
            verifiedMode: target.verifiedMode,
          };
          if (target.sleeve !== undefined) openPayload.sleeve = target.sleeve;
          const closePayload = {
            type: "signalfeed.close.v1",
            signalId: target.signalId,
            openCommitHash: target.openCommitHash,
            exitPrice: target.exitPrice ?? null,
            outcomeReason: target.outcomeReason ?? "MANUAL",
            grossPnlPct: target.grossPnlPct ?? 0,
            netPnlPct: target.netPnlPct ?? 0,
            portfolioPnlPct: target.portfolioPnlPct ?? target.netPnlPct ?? 0,
            feeBps: target.feeBps,
            closedAt: target.closedAt ?? null,
          };
          if (target.fundingPnlPct !== undefined) closePayload.fundingPnlPct = target.fundingPnlPct;

          const enc = new TextEncoder();
          const openBytes = enc.encode(JSON.stringify(sfSortDeep(openPayload)));
          const closeBytes = enc.encode(JSON.stringify(sfSortDeep(closePayload)));
          const [openHash, closeHash, openSigOk, closeSigOk] = await Promise.all([
            sfSha256Hex(openBytes),
            sfSha256Hex(closeBytes),
            crypto.subtle.verify("Ed25519", pubKey, sfB64UrlToBytes(target.openSignature), openBytes),
            crypto.subtle.verify("Ed25519", pubKey, sfB64UrlToBytes(target.closeSignature), closeBytes),
          ]);
          localWebCrypto = {
            supported: true,
            openHashMatch: openHash === target.openCommitHash,
            openSigValid: openSigOk,
            closeHashMatch: closeHash === target.closeCommitHash,
            closeSigValid: closeSigOk,
          };
        } catch {
          localWebCrypto = { supported: false, note: "Browser lacks WebCrypto Ed25519; showing server-side proof." };
        }

        sfOut.textContent = JSON.stringify(
          {
            keyId: jwks.keys?.[0]?.kid,
            keyMode: tr.keyMode,
            latestLiveClosed: {
              signalId: target.signalId,
              symbol: target.symbol,
              side: target.side,
              verifiedMode: target.verifiedMode,
              portfolioPnlPct: target.portfolioPnlPct,
              serverVerified: Boolean(closedVer.valid),
              localWebCrypto,
            },
            latestBlindedOpen: openVer
              ? {
                  signalId: openVer.signalId,
                  status: openVer.status,
                  verifiedMode: openVer.verifiedMode,
                  serverVerified: Boolean(openVer.valid),
                  directionBlinded: !openVer.outcome,
                }
              : null,
          },
          null,
          2
        );
      } catch (err) {
        sfOut.textContent = `Error: ${err instanceof Error ? err.message : String(err)}`;
      } finally {
        sfBtn.disabled = false;
      }
    });
  }
})();
