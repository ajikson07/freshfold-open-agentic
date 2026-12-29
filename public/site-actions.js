// Registers FreshFold operations with a peer or reference agent runtime.
// agent-manifest.json loads this module through actions.module. Only names in
// actions.agentTools become model tools, called website_<name>.
import { ACTION_DEFINITIONS } from "./action-definitions.js";
import { siteActions } from "./runtime.js";

export { ACTION_DEFINITIONS, siteActions };

export function registerActions(actions) {
  for (const definition of ACTION_DEFINITIONS) {
    actions.register({
      ...definition,
      execute: (args) => siteActions[`website_${definition.name}`](args),
    });
  }
}
