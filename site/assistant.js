// Starts the official browser runtime inside this page.
const status = document.querySelector("#assistant-status");
const siteBase = new URL("./", import.meta.url).href;

try {
  const { boot } = await import("./runtime/index.js");
  await boot("#agent-app", {
    originUrl: siteBase,
    sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
  });
  status.textContent = "Connect an AI model below, then ask a question.";
} catch (error) {
  status.textContent = "The assistant could not load.";
  console.error("Assistant startup failed", error);
}