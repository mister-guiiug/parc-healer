# parc-healer

Agent SDK project (`@grok/agent-sdk`). This file is for coding agents
editing the project. The served agent's prompt is `bot/instructions.md`.

## Loop

```bash
agent-sdk validate --dir .
agent-sdk info --dir . --json
agent-sdk run --dir . --message "..."
agent-sdk eval --dir .
npm run check
```

Run the CLI under Node, never Bun.

## Layout

- `bot/instructions.md` is the always-on prompt. Keep it short.
- `bot/tools/<name>.ts` is one tool per file. The filename is the tool name.
- `bot/mcp-connections/mister-parc.ts` advertises read-only parc MCP tools.
- `bot/channels/github.ts` wakes on `@parc-healer`, `[heal]`, or label `heal`.
- `bot/lib/` is shared code. Never discovered.
- `evals/` is filesystem evals (`evals/evals.config.ts` required).

## Secrets

- `FASTMCP_API_KEY` — Bearer for `https://mister-parc-mcp.fastmcp.app/mcp`
- Cursor account GitHub connection for `cursorAccount: true`

## Do not

- Grow host TypeScript for formatting or reply composition.
- Merge PRs from tools — owner decision only.
- Point `serve` at a parent folder during bring-up.
