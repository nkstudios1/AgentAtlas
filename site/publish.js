const status = document.getElementById("status");

let business;
try {
  business = JSON.parse(localStorage.getItem("agentatlas-profile")).business;
} catch {
  // No saved profile.
}
if (!business) window.location.href = "get-started.html";
else document.getElementById("website").textContent = business.website;

async function post(path, body) {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    return await response.json();
  } catch {
    return { ok: false, reason: "Could not reach the AgentAtlas server." };
  }
}

document.getElementById("verify").addEventListener("click", async () => {
  const result = await post("/api/code", { website: business.website });
  if (!result.ok) {
    status.textContent = result.reason;
    return;
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([result.code], { type: "text/plain" }));
  link.download = "agentatlas-verify.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
});

document.getElementById("list").addEventListener("click", async () => {
  status.textContent = "Checking your website…";
  const result = await post("/api/register", business);
  status.textContent = result.ok ? `${result.listing.name} is now listed.` : result.reason;
});