// AgentAtlas: serves the pages in site/ and keeps the business directory.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { createHmac } from "node:crypto";
import { lookup } from "node:dns/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getSecret, getListings, saveListing } from "./storage.mjs";
import { buildManifest, buildNetwork } from "./agents.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const site = path.join(root, "site");
const port = Number(process.env.PORT || 8080);
const origin = process.env.PUBLIC_URL || `http://127.0.0.1:${port}`;
// Without PUBLIC_URL we are on your own computer, so localhost sites are accepted.
const local = !process.env.PUBLIC_URL;
const secret = await getSecret();

const codeFor = (siteOrigin) =>
  "agentatlas-" + createHmac("sha256", secret).update(siteOrigin).digest("hex").slice(0, 32);

async function checkAddress(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Enter a full website address.");
  }
  if (local && ["localhost", "127.0.0.1"].includes(url.hostname)) return url.origin;
  if (url.protocol !== "https:") throw new Error("The website must use https.");
  // Refuse addresses that point inside our own network.
  const found = await lookup(url.hostname, { all: true }).catch(() => []);
  const isPrivate = /^(0\.|10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::|f[cd]|fe80)/i;
  if (!found.length || found.some((a) => isPrivate.test(a.address))) {
    throw new Error("That is not a public website.");
  }
  return url.origin;
}

async function fetchText(url) {
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(8000) }).catch(() => null);
  if (!response?.ok) throw new Error(`Could not read ${url}`);
  return (await response.text()).slice(0, 200000);
}

// The official kit's check that another agent can call this site.
const canBeCalled = (network) =>
  new Promise((resolve) => {
    const script = path.join(root, "tools/agentify-website/scripts/check_partner.mjs");
    execFile(process.execPath, [script, network, "--origin", origin], { timeout: 30000 }, (error) => resolve(!error));
  });

const clean = (value, max) => String(value || "").trim().slice(0, max);

async function register(body) {
  const base = await checkAddress(body.website);
  const code = await fetchText(`${base}/agentatlas-verify.txt`);
  if (code.trim() !== codeFor(base)) throw new Error("The verification code does not match.");

  const manifest = JSON.parse(await fetchText(`${base}/agent-manifest.json`));
  const id = manifest.networks?.[0]?.name;
  if (!/^[a-z][a-z0-9_]{2,40}$/.test(id || "")) throw new Error("The agent name in agent-manifest.json is not valid.");
  if ((await getListings()).some((item) => item.id === id && item.page !== `${base}/`)) {
    throw new Error(`Another business already uses the agent name ${id}.`);
  }
  const network = `${base}/${id}`;
  if (!(await canBeCalled(network))) throw new Error("Other agents can't reach your site yet. Check that all files were uploaded.");

  const entry = {
    id,
    network,
    page: `${base}/`,
    name: clean(body.name, 60),
    category: clean(body.category, 40),
    location: clean(body.location, 80),
    description: clean(body.description, 200),
  };
  if (!entry.name || !entry.category) throw new Error("Complete step 1 first.");
  await saveListing(entry);
  return entry;
}

const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json" };

http.createServer(async (request, response) => {
  const send = (status, body, type = "application/json") => {
    const headers = { "content-type": `${type}; charset=utf-8`, "cache-control": "no-store" };
    // Locks down the runtime's sandbox, as the official kit requires.
    if (request.url.startsWith("/runtime/sandbox-worker.js")) {
      headers["content-security-policy"] = "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'";
    }
    response.writeHead(status, headers);
    response.end(body);
  };
  const json = (data, status = 200) => send(status, JSON.stringify(data));
  try {
    const route = new URL(request.url, origin).pathname;

    if (request.method === "POST") {
      try {
        if (!request.headers["content-type"]?.startsWith("application/json")) throw new Error("Send JSON.");
        let text = "";
        for await (const chunk of request) {
          text += chunk;
          if (text.length > 5000) throw new Error("Too much data.");
        }
        const body = JSON.parse(text);
        if (route === "/api/code") return json({ ok: true, code: codeFor(await checkAddress(body.website)) });
        if (route === "/api/register") return json({ ok: true, listing: await register(body) });
        return json({ ok: false, reason: "Unknown request." }, 404);
      } catch (error) {
        return json({ ok: false, reason: error.message });
      }
    }

    if (route === "/api/listings") return json(await getListings());

    // AgentAtlas's own agent files. They are built fresh so new listings are included.
    if (route === "/agent-manifest.json") return json(buildManifest(await getListings()));
    if (route === "/atlas.network.json") return json(buildNetwork(await getListings()));
    if (route === "/assistant.css") {
      return send(200, await readFile(path.join(root, "tools/agentify-website/templates/assistant.css")), "text/css");
    }

    const file = path.join(site, route.endsWith("/") ? `${route}index.html` : route);
    if (!file.startsWith(site + path.sep)) return send(404, "Not found", "text/plain");
    send(200, await readFile(file), types[path.extname(file)] || "text/plain");
  } catch {
    send(404, "Not found", "text/plain");
  }
}).listen(port, process.env.HOST || "127.0.0.1", () => console.log(`Open ${origin}/`));