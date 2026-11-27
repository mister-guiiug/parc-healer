import {
  defaultGitHubAuth,
  githubChannel,
  type GitHubEventContext,
} from "@grok/agent-sdk/channels/github";
import { refWorkspaceFile, type HealGitHubRef } from "../lib/github-ref.js";

const BOT = "parc-healer";

function mentionsBot(text: string | undefined): boolean {
  if (!text) {
    return false;
  }
  const lower = text.toLowerCase();
  return lower.includes(`@${BOT}`) || lower.includes("[heal]");
}

function turn(ctx: GitHubEventContext, ref: HealGitHubRef, context: string) {
  return {
    auth: defaultGitHubAuth(ctx),
    context: [context],
    async workspaceFiles() {
      return refWorkspaceFile(ref);
    },
  };
}

/**
 * Wakes on @parc-healer / [heal] / label heal.
 * Mixed issue+PR events → fresh session each delivery (`github.none/v2`);
 * tools read `github/ref.json` seeded here.
 */
export default githubChannel({
  botName: BOT,
  cursorAccount: true,
  continuation: "github.none/v2",
  deliverReplies: false,
  onIssue: (ctx, issue) => {
    if (issue.action !== "opened" && issue.action !== "reopened") {
      return null;
    }
    if (!mentionsBot(issue.title) && !mentionsBot(issue.body)) {
      return null;
    }
    return turn(
      ctx,
      {
        owner: ctx.repository.owner,
        repo: ctx.repository.name,
        number: issue.number,
        kind: "issue",
      },
      "Parc self-heal request on this issue. Read mister-parc, then post_heal_plan once.",
    );
  },
  onComment: (ctx, comment) => {
    if (!mentionsBot(comment.body)) {
      return null;
    }
    const kind =
      ctx.conversation.kind === "issue" ? "issue" : "pull_request";
    return turn(
      ctx,
      {
        owner: ctx.repository.owner,
        repo: ctx.repository.name,
        number: ctx.conversation.number,
        kind,
      },
      "User asked parc-healer on this thread. Read mister-parc, then post_heal_plan once.",
    );
  },
  onPullRequest: (ctx, pr) => {
    if (pr.draft) {
      return null;
    }
    if (pr.action !== "opened" && pr.action !== "ready_for_review" && pr.action !== "labeled") {
      return null;
    }
    if (pr.action === "labeled" && pr.label?.name !== "heal") {
      return null;
    }
    if (pr.action !== "labeled" && !mentionsBot(pr.title) && !mentionsBot(pr.body)) {
      return null;
    }
    return turn(
      ctx,
      {
        owner: ctx.repository.owner,
        repo: ctx.repository.name,
        number: pr.number,
        kind: "pull_request",
      },
      "Remediation PR or heal label. Confirm against mister-parc, then post_heal_plan once. Never merge.",
    );
  },
});
