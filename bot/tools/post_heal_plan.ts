import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import { z } from "zod";
import { resolveHealRef } from "../lib/github-ref.js";

/**
 * Posts one remediation plan on the session's GitHub issue or PR.
 * Never merges. Call once per turn.
 */
export default defineTool({
  description: prompt`
    Post the self-heal remediation plan on this session's GitHub issue or pull request.
    Call once. Do not merge.
  `,
  effect: "write",
  inputSchema: z.object({
    body: z.string().min(1).describe("Markdown plan: problem, evidence, steps, risks."),
  }),
  async execute({ body }, ctx) {
    if (ctx.session.purpose === "eval") {
      return { posted: false, reason: "eval" };
    }

    const ref = await resolveHealRef(
      ctx.workspaceDir,
      ctx.session.continuationKey ?? "",
    );
    if (ref === undefined) {
      throw new Error("post_heal_plan requires a GitHub issue or pull request session");
    }

    const octokit = await ctx.host.github.getOctokit();
    const response = await octokit.rest.issues.createComment({
      owner: ref.owner,
      repo: ref.repo,
      issue_number: ref.number,
      body,
    });

    return {
      posted: true,
      kind: ref.kind,
      target: `${ref.owner}/${ref.repo}#${ref.number}`,
      url: response.data.html_url ?? null,
    };
  },
});
