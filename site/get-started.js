const KEY = "agentatlas-profile";
const form = document.getElementById("business-form");
const status = document.getElementById("status");

// Fill the form with anything saved earlier.
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) || {};
    for (const [name, value] of Object.entries(saved.business || {})) {
      if (form.elements[name]) form.elements[name].value = value;
    }
  } catch {
    // Nothing usable saved, so start with an empty form.
  }
}

// https is required, except for sites running on your own computer.
function isAllowedUrl(value) {
  const url = new URL(value);
  const local = ["localhost", "127.0.0.1"].includes(url.hostname);
  return url.protocol === "https:" || (local && url.protocol === "http:");
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const business = Object.fromEntries(new FormData(form));
  for (const key of Object.keys(business)) business[key] = business[key].trim();

  if (Object.values(business).some((value) => !value)) {
    status.textContent = "Please fill in every field.";
    return;
  }
  if (!isAllowedUrl(business.website)) {
    status.textContent = "Your website address must start with https://";
    return;
  }

  business.website = new URL(business.website).origin;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) || {};
    localStorage.setItem(KEY, JSON.stringify({ ...saved, business }));
        window.location.href = "services.html";
  } catch {
    status.textContent = "Your browser blocked saving. Turn off private mode and try again.";
  }
});

load();