import { defineEval } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description: "Agent calls parc_snapshot for a compact à-faire summary.",
  async test(t) {
    await t.send(
      "Donne un résumé des problèmes du parc. Utilise l'outil parc_snapshot.",
    );
    t.succeeded();
    t.calledTool("parc_snapshot");
  },
});
