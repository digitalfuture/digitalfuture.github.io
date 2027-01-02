import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

function loadEnvFile(filePath) {
  const env = {};
  if (!fs.existsSync(filePath)) return env;
  for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
  }
  return env;
}

const guardEnvPath = path.resolve(rootDir, "..", "agentguard", ".env.local");
const fileEnv = loadEnvFile(guardEnvPath);
const token = process.env.CLOUDFLARE_API_TOKEN || fileEnv.CLOUDFLARE_API_TOKEN;
const accountId = process.env.CLOUDFLARE_ACCOUNT_ID || fileEnv.CLOUDFLARE_ACCOUNT_ID;
const scriptName = "digitalfuture-hub";
const zoneId = "e2168c239c57736e2a44be7b34b77513";
const apexDomain = "digitalfuture.app";
const wwwDomain = "www.digitalfuture.app";

if (!token || !accountId) {
  console.error("Missing CLOUDFLARE_API_TOKEN or CLOUDFLARE_ACCOUNT_ID");
  process.exit(1);
}

const API = `https://api.cloudflare.com/client/v4/accounts/${accountId}`;
const authHeaders = { Authorization: `Bearer ${token}` };

async function cfJson(urlPath, init = {}) {
  const res = await fetch(`${API}${urlPath}`, {
    ...init,
    headers: { ...authHeaders, ...(init.headers || {}) },
  });
  const text = await res.text();
  const data = JSON.parse(text);
  if (!res.ok || data.success === false) {
    throw new Error(`Cloudflare API error (${res.status}) ${urlPath}: ${JSON.stringify(data.errors || data)}`);
  }
  return data.result;
}

function buildWorkerSource() {
  const textFiles = {
    "/index.html": { content: fs.readFileSync(path.join(rootDir, "index.html"), "utf8"), type: "text/html; charset=utf-8", cache: "public, max-age=300" },
    "/styles.css": { content: fs.readFileSync(path.join(rootDir, "styles.css"), "utf8"), type: "text/css; charset=utf-8", cache: "public, max-age=86400" },
    "/app.js": { content: fs.readFileSync(path.join(rootDir, "app.js"), "utf8"), type: "text/javascript; charset=utf-8", cache: "public, max-age=86400" },
    "/llms.txt": { content: fs.readFileSync(path.join(rootDir, "llms.txt"), "utf8"), type: "text/plain; charset=utf-8", cache: "public, max-age=3600" },
    "/robots.txt": { content: fs.readFileSync(path.join(rootDir, "robots.txt"), "utf8"), type: "text/plain; charset=utf-8", cache: "public, max-age=86400" },
    "/.well-known/ai-catalog.json": {
      content: fs.readFileSync(path.join(rootDir, ".well-known", "ai-catalog.json"), "utf8"),
      type: "application/json; charset=utf-8",
      cache: "public, max-age=300",
      cors: true,
    },
  };

  const cardsDir = path.join(rootDir, ".well-known", "mcp", "cards");
  if (fs.existsSync(cardsDir)) {
    for (const file of fs.readdirSync(cardsDir).filter((f) => f.endsWith(".json")).sort()) {
      textFiles[`/.well-known/mcp/cards/${file}`] = {
        content: fs.readFileSync(path.join(cardsDir, file), "utf8"),
        type: "application/json; charset=utf-8",
        cache: "public, max-age=300",
        cors: true,
      };
    }
  }

  const challengePath = path.join(rootDir, ".well-known", "cogdepot-challenge.txt");
  if (fs.existsSync(challengePath)) {
    textFiles["/.well-known/cogdepot-challenge.txt"] = {
      content: fs.readFileSync(challengePath, "utf8"),
      type: "text/plain; charset=utf-8",
      cache: "no-store",
      cors: true,
    };
  }

  const binaryFiles = {
    "/icon.png": { b64: fs.readFileSync(path.join(rootDir, "icon.png")).toString("base64"), type: "image/png", cache: "public, max-age=86400" },
    "/favicon.ico": { b64: fs.readFileSync(path.join(rootDir, "favicon.ico")).toString("base64"), type: "image/x-icon", cache: "public, max-age=86400" },
  };

  return `
const TEXT_FILES = ${JSON.stringify(textFiles)};
const BINARY_FILES = ${JSON.stringify(binaryFiles)};
const BIN_CACHE = new Map();

function decodeBase64(b64) {
  let cached = BIN_CACHE.get(b64);
  if (cached) return cached;
  const raw = atob(b64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  BIN_CACHE.set(b64, bytes);
  return bytes;
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.hostname === "${wwwDomain}") {
      return Response.redirect(\`https://${apexDomain}\${url.pathname}\${url.search}\`, 301);
    }

    const method = request.method.toUpperCase();
    if (method === "POST" && url.pathname === "/_cogdepot/liveness") {
      try {
        const body = await request.json();
        const nonce = body && typeof body.nonce === "string" ? body.nonce : "";
        if (!/^[a-f0-9]{16,128}$/i.test(nonce)) {
          return new Response(JSON.stringify({ error: "Invalid nonce" }), {
            status: 400,
            headers: {
              "Content-Type": "application/json; charset=utf-8",
              "Cache-Control": "no-store",
              "X-Content-Type-Options": "nosniff",
            },
          });
        }
        return new Response(JSON.stringify({ nonce }), {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
          },
        });
      } catch {
        return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
          status: 400,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
          },
        });
      }
    }

    if (method !== "GET" && method !== "HEAD") {
      return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
    }

    if (url.pathname === "/health") {
      const body = JSON.stringify({
        status: "ok",
        name: "DigitalFuture Hub",
        domain: "${apexDomain}",
        services: 14,
      });
      return new Response(method === "HEAD" ? null : body, {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    const key = url.pathname === "/" ? "/index.html" : url.pathname;
    const textEntry = TEXT_FILES[key];
    if (textEntry) {
      const headers = {
        "Content-Type": textEntry.type,
        "Cache-Control": textEntry.cache,
        "X-Content-Type-Options": "nosniff",
      };
      if (textEntry.cors) headers["Access-Control-Allow-Origin"] = "*";
      return new Response(method === "HEAD" ? null : textEntry.content, { status: 200, headers });
    }

    const binEntry = BINARY_FILES[key];
    if (binEntry) {
      const bytes = method === "HEAD" ? null : decodeBase64(binEntry.b64);
      return new Response(bytes, {
        status: 200,
        headers: {
          "Content-Type": binEntry.type,
          "Cache-Control": binEntry.cache,
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    return new Response(method === "HEAD" ? null : "Not found", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8", "X-Content-Type-Options": "nosniff" },
    });
  },
};
`;
}

async function main() {
  const sub = await cfJson("/workers/subdomain");
  const workerCode = buildWorkerSource();
  console.log(`Built in-memory worker bundle: ${(workerCode.length / 1024).toFixed(1)} KB`);

  const metadata = {
    main_module: "worker.js",
    compatibility_date: "2026-01-15",
    bindings: [],
  };

  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
  form.append("worker.js", new Blob([workerCode], { type: "application/javascript+module" }), "worker.js");

  await cfJson(`/workers/scripts/${scriptName}`, { method: "PUT", body: form });
  await cfJson(`/workers/scripts/${scriptName}/subdomain`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ enabled: true }),
  });
  console.log(`Uploaded Worker '${scriptName}' -> https://${scriptName}.${sub.subdomain}.workers.dev`);

  for (const hostname of [apexDomain, wwwDomain]) {
    await cfJson("/workers/domains", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        environment: "production",
        zone_id: zoneId,
        hostname,
        service: scriptName,
      }),
    });
    console.log(`Bound Custom Domain: https://${hostname} -> ${scriptName}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
