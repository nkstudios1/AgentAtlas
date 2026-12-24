// Lets other agent sites read the same public details.
import { PROFILE } from "../agent-profile.js";

export function registerActions(actions) {
  actions.register({ ...{
    name: "get_business", effect: "read",
    description: "Read this business's published details, services, prices and opening days.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => PROFILE,
  }, availability: "bridge", callerOrigins: ["*"] });
}
