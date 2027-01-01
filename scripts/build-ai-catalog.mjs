import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, "..", ".well-known", "ai-catalog.json");
const PUBLISHER = "digitalfuture.cloud.run";

const SERVICES = [
  ["agentguard", "AgentGuard + AgentPulse", "https://agentguard.pulauberapi.workers.dev", "MCP tool-poisoning scanner, x402 endpoint auditor, prompt-injection sanitizer, stale-state and cross-agent handoff QA, and a live radar of safe x402 endpoints.", ["is this MCP server safe to connect to?", "find a safe x402 endpoint for sec edgar", "validate this agent handoff for stale state"], "$0.001-$0.005"],
  ["agentproof", "AgentProof", "https://agentproof.pulauberapi.workers.dev", "Ed25519 signed web attestations, A2A JSON notary and signed URL diff oracle.", ["sign a tamper-proof attestation of this web page", "notarize this JSON agreement between agents"], "$0.001-$0.005"],
  ["chaindecode", "ChainDecode", "https://chaindecode.pulauberapi.workers.dev", "EVM/Base calldata and ABI decoder with pre-flight transaction approval risk audit.", ["decode this transaction calldata", "is this token approval risky?"], "$0.002-$0.003"],
  ["filingfeed", "FilingFeed", "https://filingfeed.pulauberapi.workers.dev", "SEC EDGAR filings, US-GAAP XBRL financials and US Federal Register as clean JSON.", ["latest 10-K filings for NVDA", "Apple R&D expense from XBRL"], "$0.002-$0.003"],
  ["pkgshield", "PkgShield", "https://pkgshield.pulauberapi.workers.dev", "npm and PyPI supply-chain CVE, OSV malware, typosquatting and license auditor.", ["is this npm package safe to install?", "check pypi package for malware"], "$0.001-$0.003"],
  ["scrubfix", "ScrubFix", "https://scrubfix.pulauberapi.workers.dev", "Deterministic PII and secret redactor, broken JSON repair and RFC-4180 CSV normalizer.", ["redact PII and API keys from this text", "repair this broken JSON"], "$0.001-$0.002"],
  ["finmath", "FinMath", "https://finmath.pulauberapi.workers.dev", "Deterministic VAT/GST/sales-tax math, IBAN/SWIFT/LEI validation and global business-day calendars.", ["calculate VAT for this invoice", "validate this IBAN"], "$0.001"],
  ["agentlint", "AgentLint", "https://agentlint.pulauberapi.workers.dev", "Validator for x402 v1/v2 responses, MCP server.json and A2A/OpenAPI 3.1 specs.", ["lint my x402 402 response", "validate my MCP server.json"], "$0.001"],
  ["docparse", "DocParse", "https://docparse.cloud.run", "PDF, DOCX, XLSX and HTML to clean Markdown and JSON/CSV tables.", ["convert this PDF to markdown", "extract tables from this xlsx"], "$0.002-$0.005"],
  ["docforge", "DocForge", "https://docforge.cloud.run", "Binary PDF reports, exact-math invoices, Excel .xlsx with SUM formulas and Word .docx generator.", ["generate a PDF invoice", "create an xlsx report with totals"], "$0.003-$0.005"],
  ["sanctionsguard", "SanctionsGuard", "https://sanctionsguard.cloud.run", "OFAC, UN, EU and UK sanctions screening, ScamSniffer phishing intel and Level 1.5 pre-flight crypto wallet AML risk.", ["is this wallet sanctioned?", "screen this company against OFAC", "pre-flight risk check for this crypto address"], "$0.01-$0.05"],
];

const catalog = {
  "@context": "https://agenticresourcediscovery.org/context/v1",
  specVersion: "1.0",
  publisher: {
    identifier: PUBLISHER,
    displayName: "DigitalFuture",
    url: "https://digitalfuture.cloud.run",
    repository: "https://github.com/digitalfuture",
  },
  entries: SERVICES.map(([id, name, base, description, queries, price]) => ({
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
      registryName: `io.github.digitalfuture/${id}-x402`,
      repository: `https://github.com/digitalfuture/${id}-x402`,
    },
  })),
};

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(catalog, null, 2) + "\n", "utf8");
console.log(`Wrote ${OUT}: ${catalog.entries.length} entries`);
