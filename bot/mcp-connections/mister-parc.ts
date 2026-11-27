import { defineConnection } from "@grok/agent-sdk/connections";

/** Read-only parc dashboard + socle tools (Horizon / FastMCP). */
export default defineConnection({
  url: "https://mister-parc-mcp.fastmcp.app/mcp",
  headers: {
    Authorization: "Bearer ${FASTMCP_API_KEY}",
  },
  advertiseTools: true,
  optional: true,
});
