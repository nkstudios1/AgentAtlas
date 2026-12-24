// The only place that decides what becomes public. Step 4 uses this too.
export const keys = {
  service: (s) => JSON.stringify(["service", s.name]),
  price: (s) => JSON.stringify(["price", s.name]),
  detail: (s, d) => JSON.stringify(["detail", s.name, d.label]),
};

// Contact details and requests stay off until the owner turns them on.
const OFF_BY_DEFAULT = ["email", "phone", "takeRequests"];

export function isAllowed(permissions, key) {
  return permissions[key] ?? !OFF_BY_DEFAULT.includes(key);
}

export function publicProfile({ business, offer, permissions = {} }) {
  const can = (key) => isAllowed(permissions, key);
  const services = offer.services
    .filter((s) => can(keys.service(s)))
    .map((s) => ({
      name: s.name,
      description: s.description,
      ...(can(keys.price(s)) && { price: s.price, currency: offer.currency }),
      details: s.details.filter((d) => can(keys.detail(s, d))),
    }));

  const contact = {};
  if (can("email")) contact.email = offer.contact.email;
  if (can("phone") && offer.contact.phone) contact.phone = offer.contact.phone;

  return {
    business,
    services,
    ...(can("openDays") && { openDays: offer.openDays }),
    contact,
    actions: { takeRequests: can("takeRequests") },
  };
}