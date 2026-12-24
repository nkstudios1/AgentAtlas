// One command: unpacks your newest agent files, serves the sample site and checks it.
import { readdirSync, statSync } from "node:fs";
import { spawn, spawnSync, execFileSync } from "node:child_process";
import { homedir } from "node:os";
import path from "node:path";

const downloads = path.join(homedir(), "Downloads");
const newest = readdirSync(downloads)
  .filter((f) => /-agent-files.*\.zip$/.test(f))
  .map((f) => path.join(downloads, f))
  .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
if (!newest) {
  console.log("No agent files in Downloads. Press 'Download files' in AgentAtlas first.");
  process.exit(1);
}

const site = path.join("examples", "sample-site");
if (process.platform === "win32") {
  const tar = path.join(process.env.SystemRoot, "System32", "tar.exe");
  execFileSync(tar, ["-xf", newest, "-C", site]);
} else {
  execFileSync("unzip", ["-oq", newest, "-d", site]);
}
console.log(`Unpacked ${path.basename(newest)}`);

const scripts = path.join("tools", "agentify-website", "scripts");
const server = spawn(process.execPath,
  [path.join(scripts, "serve_site.mjs"), site, "--port", "8200", "--open-as", "localhost"],
  { stdio: "ignore" });

setTimeout(() => {
  const name = path.basename(newest).split("-agent-files")[0];
  const check = spawnSync(process.execPath,
    [path.join(scripts, "check_partner.mjs"), `http://localhost:8200/${name}`, "--origin", "http://127.0.0.1:8080"],
    { stdio: "inherit" });
  if (check.status === 0) console.log("\nPASSED. Your agent files work.");
  else console.log("\nFAILED. Close every terminal, open a new one and run this again.");
  server.kill();
  process.exit(check.status);
}, 1500);