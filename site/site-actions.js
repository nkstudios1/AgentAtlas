// What the AgentAtlas assistant can do on this site: read the directory.
export function registerActions(actions) {
  actions.register({
    name: "search_directory",
    effect: "read",
    description: "List the businesses in the AgentAtlas directory, with category, location and partner tool name.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: async () => {
      const listings = await (await fetch("/api/listings", { cache: "no-store" })).json();
      return {
        businesses: listings.map(({ id, name, category, location, description, page }) =>
          ({ tool: id, name, category, location, description, page })),
      };
    },
  });
}