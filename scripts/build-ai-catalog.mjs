import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, "..", ".well-known", "ai-catalog.json");
const PUBLISHER = "digitalfuture.app";

const SERVICES = [
  ["agentguard", "AgentGuard + AgentPulse", "https://guard.digitalfuture.app", "MCP tool-poisoning scanner, x402 endpoint auditor, prompt-injection sanitizer, stale-state and cross-agent handoff QA, and a live radar of safe x402 endpoints.", ["is this MCP server safe to connect to?", "find a safe x402 endpoint for sec edgar", "validate this agent handoff for stale state"], "$0.001-$0.005", "io.github.digitalfuture/agentguard-x402", "https://github.com/digitalfuture/agentguard-x402"],
  ["agentproof", "AgentProof", "https://proof.digitalfuture.app", "Ed25519 signed web attestations, A2A JSON notary and signed URL diff oracle.", ["sign a tamper-proof attestation of this web page", "notarize this JSON agreement between agents"], "$0.001-$0.005", "io.github.digitalfuture/agentproof-x402", "https://github.com/digitalfuture/agentproof-x402"],
  ["chaindecode", "ChainDecode", "https://decode.digitalfuture.app", "EVM/Base calldata and ABI decoder with pre-flight transaction approval risk audit.", ["decode this transaction calldata", "is this token approval risky?"], "$0.002-$0.003", "io.github.digitalfuture/chaindecode-x402", "https://github.com/digitalfuture/chaindecode-x402"],
  ["filingfeed", "FilingFeed", "https://filings.digitalfuture.app", "SEC EDGAR filings, US-GAAP XBRL financials and US Federal Register as clean JSON.", ["latest 10-K filings for NVDA", "Apple R&D expense from XBRL"], "$0.002-$0.003", "io.github.digitalfuture/filingfeed-x402", "https://github.com/digitalfuture/filingfeed-x402"],
  ["pkgshield", "PkgShield", "https://pkgshield.digitalfuture.app", "npm and PyPI supply-chain CVE, OSV malware, typosquatting and license auditor.", ["is this npm package safe to install?", "check pypi package for malware"], "$0.001-$0.003", "io.github.digitalfuture/pkgshield-x402", "https://github.com/digitalfuture/pkgshield-x402"],
  ["scrubfix", "ScrubFix", "https://scrubfix.digitalfuture.app", "Deterministic PII and secret redactor, broken JSON repair and RFC-4180 CSV normalizer.", ["redact PII and API keys from this text", "repair this broken JSON"], "$0.001-$0.002", "io.github.digitalfuture/scrubfix-x402", "https://github.com/digitalfuture/scrubfix-x402"],
  ["finmath", "FinMath", "https://finmath.digitalfuture.app", "Deterministic VAT/GST/sales-tax math, IBAN/SWIFT/LEI validation and global business-day calendars.", ["calculate VAT for this invoice", "validate this IBAN"], "$0.001", "io.github.digitalfuture/finmath-x402", "https://github.com/digitalfuture/finmath-x402"],
  ["agentlint", "AgentLint", "https://lint.digitalfuture.app", "Validator for x402 v1/v2 responses, MCP server.json and A2A/OpenAPI 3.1 specs.", ["lint my x402 402 response", "validate my MCP server.json"], "$0.001", "io.github.digitalfuture/agentlint-x402", "https://github.com/digitalfuture/agentlint-x402"],
  ["docparse", "DocParse", "https://docparse.cloud.run", "PDF, DOCX, XLSX and HTML to clean Markdown and JSON/CSV tables.", ["convert this PDF to markdown", "extract tables from this xlsx"], "$0.002-$0.005", "io.github.digitalfuture/docparse-x402", "https://github.com/digitalfuture/docparse-x402"],
  ["docforge", "DocForge", "https://docforge.cloud.run", "Binary PDF reports, exact-math invoices, Excel .xlsx with SUM formulas and Word .docx generator.", ["generate a PDF invoice", "create an xlsx report with totals"], "$0.003-$0.005", "io.github.digitalfuture/docforge-x402", "https://github.com/digitalfuture/docforge-x402"],
  ["sanctionsguard", "SanctionsGuard", "https://sanctionsguard.cloud.run", "OFAC, UN, EU and UK sanctions screening, ScamSniffer phishing intel and Level 1.5 pre-flight crypto wallet AML risk.", ["is this wallet sanctioned?", "screen this company against OFAC", "pre-flight risk check for this crypto address"], "$0.01-$0.05", "io.github.digitalfuture/sanctionsguard-x402", "https://github.com/digitalfuture/sanctionsguard-x402"],
  ["tokenguard", "TokenGuard", "https://tokenguard.cloud.run", "Pre-trade Solana SPL and EVM token honeypot, mint/freeze authority, liquidity and rug-pull risk oracle (grade A+..F).", ["is this Solana token safe to buy?", "audit this Base token for honeypot risk"], "$0.01-$0.02", "io.github.digitalfuture/tokenguard-mcp", "https://github.com/digitalfuture/tokenguard-mcp"],
  ["marketpulse", "MarketPulse", "https://marketpulse-mcp.cloud.run", "Real-time crypto derivatives and DeFi oracle: Hyperliquid funding carry, Polymarket movers, Fear & Greed, and DeFiLlama yields/stablecoins.", ["current Hyperliquid funding rates", "top Polymarket movers today", "best stablecoin DeFi yields"], "$0.005-$0.01", "io.github.digitalfuture/marketpulse-mcp", "https://github.com/digitalfuture/marketpulse-mcp"],
  ["signalfeed", "SignalFeed", "https://signals.digitalfuture.app", "Cryptographically blinded Ed25519 crypto trading signals and live portfolio weights (weightPct, leverage, cashPct) backed by 2,858 closed trades (+891.69%, Sharpe 2.55).", ["get live blinded crypto trading signals", "check verified signal track record", "get current crypto portfolio allocation"], "$0.05", "io.github.digitalfuture/signalfeed-mcp", "https://github.com/digitalfuture/signalfeed-mcp"],
];

const catalog = {
  "@context": "https://agenticresourcediscovery.org/context/v1",
  specVersion: "1.0",
  publisher: {
    identifier: PUBLISHER,
    displayName: "DigitalFuture",
    url: "https://digitalfuture.app",
    repository: "https://github.com/digitalfuture",
  },
  entries: SERVICES.map(([id, name, base, description, queries, price, registryName, repository]) => ({
    identifier: `urn:air:${PUBLISHER}:mcp:${id}`,
    displayName: name,
    type: "application/vnd.mcp+json",
    url: `${base}/mcp`,
    description,
    representativeQueries: queries,
    metadata: {
      transport: "streamable-http",
      openapi: `${base}/openapi.json`,
      x402: `${base}/.well-known/x402`,
      agentCard: `${base}/.well-known/agent.json`,
      pricingUsd: price,
      paymentRails: ["x402:base-usdc", "x402:solana-usdc", "polar:card-key"],
      registryName,
      repository,
    },
  })),
};

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(catalog, null, 2) + "\n", "utf8");
console.log(`Wrote ${OUT}: ${catalog.entries.length} entries`);
