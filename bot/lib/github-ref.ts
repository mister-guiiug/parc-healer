import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { parseGitHubPrContinuationKey } from "@grok/agent-sdk/channels/github";

export type HealGitHubRef = {
  owner: string;
  repo: string;
  number: number;
  kind: "pull_request" | "issue";
};

export function refWorkspaceFile(ref: HealGitHubRef): Record<string, string> {
  return {
    "github/ref.json": `${JSON.stringify(ref)}\n`,
  };
}

export async function resolveHealRef(
  workspaceDir: string,
  continuationKey: string,
): Promise<HealGitHubRef | undefined> {
  try {
    const raw = await readFile(join(workspaceDir, "github/ref.json"), "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === "object" &&
      !Array.isArray(parsed) &&
      typeof (parsed as HealGitHubRef).owner === "string" &&
      typeof (parsed as HealGitHubRef).repo === "string" &&
      typeof (parsed as HealGitHubRef).number === "number"
    ) {
      const kind =
        (parsed as HealGitHubRef).kind === "issue" ? "issue" : "pull_request";
      return {
        owner: (parsed as HealGitHubRef).owner,
        repo: (parsed as HealGitHubRef).repo,
        number: (parsed as HealGitHubRef).number,
        kind,
      };
    }
  } catch {
    /* fall through */
  }

  const pr = parseGitHubPrContinuationKey(continuationKey);
  if (pr !== undefined) {
    return { ...pr, kind: "pull_request" };
  }

  const match =
    /^(?:cont:)?github-issue:([^/#\s]+)\/([^#\s]+)#(\d+)/.exec(continuationKey);
  if (match === null) {
    return undefined;
  }
  return {
    owner: match[1]!,
    repo: match[2]!,
    number: Number(match[3]),
    kind: "issue",
  };
}
