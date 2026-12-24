import { publicProfile } from "./public-profile.js";
import { zip } from "./zip.js";

const status = document.getElementById("status");
const button = document.getElementById("download");

let profile = {};
try {
  profile = JSON.parse(localStorage.getItem("agentatlas-profile")) || {};
} catch {
  // Handled below as a missing profile.
}
if (!profile.business || !profile.offer) window.location.href = "get-started.html";

// A short machine name such as "sweet_crumb", used for the agent network.
function networkName(name) {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^[_0-9]+|_+$/g, "");
  return (slug.length >= 3 ? slug : `business_${slug}`).slice(0, 40).replace(/_+$/, "");
}

async function load(path) {
  const response = await fetch(path, { cache: "no-store" });
  if (!response.ok) throw new Error(`Could not read ${path}`);
  return response;
}

async function buildFiles() {
  const id = networkName(profile.business.name);
  // Quotes and backslashes would break the JSON files the name is placed in.
  const name = profile.business.name.replace(/["\\]/g, "");
  const template = await (await load("agent-template/template.json")).json();
  const fill = (text) => text.replaceAll("zzid", id).replaceAll("ZZNAME", () => name);

  const files = {};
  for (const [path, text] of Object.entries(template)) files[fill(path)] = fill(text);

  const data = JSON.stringify(publicProfile(profile), null, 2);
  files["agent-profile.js"] = `// Public details only. Anyone can read this file.\nexport const PROFILE = ${data};\n`;

  const runtime = await (await load("agent-template/runtime-files.json")).json();
  await Promise.all(runtime.map(async (file) => {
    const bytes = await (await load(`runtime/${file}`)).arrayBuffer();
    files[`runtime/${file}`] = new Uint8Array(bytes);
  }));
  return { id, files };
}

button.addEventListener("click", async () => {
  button.disabled = true;
  status.textContent = "Preparing your files…";
  try {
    const { id, files } = await buildFiles();
    const link = document.createElement("a");
    link.href = URL.createObjectURL(zip(files));
    link.download = `${id}-agent-files.zip`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    status.textContent = `Downloaded ${link.download}.`;
  } catch (error) {
    status.textContent = error.message;
  }
  button.disabled = false;
});