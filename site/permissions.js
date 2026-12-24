import { keys, isAllowed, publicProfile } from "./public-profile.js";

const KEY = "agentatlas-profile";
const form = document.getElementById("permissions-form");
const options = document.getElementById("options");
const preview = document.getElementById("preview");
const status = document.getElementById("status");

let profile = {};
try {
  profile = JSON.parse(localStorage.getItem(KEY)) || {};
} catch {
  // Handled below as a missing profile.
}
const permissions = { ...profile.permissions };

function showPreview() {
  preview.textContent = JSON.stringify(publicProfile({ ...profile, permissions }), null, 2);
}

function group(title) {
  const box = document.createElement("fieldset");
  const legend = document.createElement("legend");
  legend.textContent = title;
  box.append(legend);
  options.append(box);
  return box;
}

function toggle(box, key, text) {
  const label = document.createElement("label");
  const input = document.createElement("input");
  input.type = "checkbox";
  input.checked = isAllowed(permissions, key);
  input.onchange = () => {
    permissions[key] = input.checked;
    showPreview();
  };
  label.append(input, ` ${text}`);
  box.append(label);
}

function build() {
  for (const service of profile.offer.services) {
    const box = group(service.name);
    toggle(box, keys.service(service), "Show this service");
    toggle(box, keys.price(service), "Show its price");
    for (const detail of service.details) {
      toggle(box, keys.detail(service, detail), `Show "${detail.label}"`);
    }
  }
  const info = group("Your details");
  toggle(info, "openDays", "Show open days");
  toggle(info, "email", "Show email");
  if (profile.offer.contact.phone) toggle(info, "phone", "Show phone");

  const actions = group("Actions");
  toggle(actions, "takeRequests", "Let agents send requests (you confirm each one)");
  showPreview();
}

if (profile.business && profile.offer) {
  build();
} else {
  window.location.href = "get-started.html";
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...profile, permissions }));
        window.location.href = "generate.html";
  } catch {
    status.textContent = "Your browser blocked saving. Turn off private mode and try again.";
  }
});