const KEY = "agentatlas-profile";
const form = document.getElementById("offer-form");
const list = document.getElementById("services");
const status = document.getElementById("status");

function readProfile() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

function copy(templateId) {
  return document.getElementById(templateId).content.firstElementChild.cloneNode(true);
}

const field = (parent, key) => parent.querySelector(`[data-key="${key}"]`);

function addExtra(card, extra = {}) {
  const row = copy("extra-template");
  field(row, "label").value = extra.label || "";
  field(row, "value").value = extra.value || "";
  row.querySelector(".remove-extra").onclick = () => row.remove();
  card.querySelector(".extras").append(row);
}

function addService(service = {}) {
  const card = copy("service-template");
  field(card, "name").value = service.name || "";
  field(card, "price").value = service.price ?? "";
  field(card, "description").value = service.description || "";
  (service.details || []).forEach((extra) => addExtra(card, extra));
  card.querySelector(".add-extra").onclick = () => addExtra(card);
  card.querySelector(".remove-service").onclick = () => card.remove();
  list.append(card);
}

// Turn the form into the structure the agent will read.
function collect() {
  const text = (parent, key) => field(parent, key).value.trim();
  const services = [...list.querySelectorAll(".service")].map((card) => ({
    name: text(card, "name"),
    price: text(card, "price") === "" ? null : Number(text(card, "price")),
    description: text(card, "description"),
    details: [...card.querySelectorAll(".extra")].map((row) => ({
      label: text(row, "label"),
      value: text(row, "value"),
    })),
  }));
  const data = new FormData(form);
  return {
    currency: data.get("currency").trim().toUpperCase(),
    services,
    openDays: data.getAll("days"),
    contact: { email: data.get("email").trim(), phone: data.get("phone").trim() },
  };
}

function load() {
  const offer = readProfile().offer;
  if (!offer) return addService();
  form.elements.currency.value = offer.currency;
  form.elements.email.value = offer.contact.email;
  form.elements.phone.value = offer.contact.phone;
  form.querySelectorAll('[name="days"]').forEach((box) => {
    box.checked = offer.openDays.includes(box.value);
  });
  offer.services.forEach(addService);
}

document.getElementById("add-service").onclick = () => addService();

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const offer = collect();
  const blank = offer.services.some(
    (s) => !s.name || s.details.some((d) => !d.label || !d.value)
  );
  if (!offer.services.length || blank) {
    status.textContent = "Add at least one service and fill in every field you added.";
    return;
  }
  if (!offer.openDays.length) {
    status.textContent = "Choose at least one open day.";
    return;
  }
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...readProfile(), offer }));
    window.location.href = "permissions.html";
  } catch {
    status.textContent = "Your browser blocked saving. Turn off private mode and try again.";
  }
});

load();