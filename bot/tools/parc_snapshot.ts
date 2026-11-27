import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import { z } from "zod";

const niveauSchema = z.enum(["critique", "attention", "decision", "entretien"]);

type Niveau = z.infer<typeof niveauSchema>;

type DepotDetail = {
  depot?: string;
  retard?: number;
};

type PaquetDetail = {
  paquet?: string;
  cible?: string;
  gravite?: string;
  depots?: Array<{ depot?: string; version?: string }>;
};

type AFaireItem = {
  cle?: string;
  niveau?: string;
  titre?: string;
  n?: number;
  details?: Array<DepotDetail | PaquetDetail>;
};

type Snapshot = {
  genere: string | null;
  page: string | null;
  niveaux: Array<{
    cle: string | null;
    niveau: Niveau | null;
    titre: string | null;
    n: number;
    depots: string[];
    paquets: string[];
  }>;
};

/**
 * Compact view of parc « À faire », via mister-parc MCP.
 * Prefer this over dumping raw MCP payloads into the user reply.
 */
export default defineTool({
  description: prompt`
    Fetch the parc « À faire » list and return a short summary by niveau and depot.
    Use before drafting a remediation plan.
  `,
  effect: "read",
  inputSchema: z.object({
    niveau: niveauSchema.optional().describe("Keep only this severity level."),
  }),
  async execute({ niveau }, ctx): Promise<Snapshot> {
    const raw = await ctx.host.mcp.callTool("mister-parc", "parc_a_faire", {
      niveau: niveau ?? null,
      rubrique: null,
    });
    const payload = asRecord(raw);
    const items = Array.isArray(payload.items) ? (payload.items as AFaireItem[]) : [];
    return {
      genere: asString(payload.genere),
      page: asString(payload.page),
      niveaux: items.map(summarizeItem),
    };
  },
});

function asString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      /* ignore */
    }
  }
  return {};
}

function summarizeItem(item: AFaireItem): Snapshot["niveaux"][number] {
  const depots = new Set<string>();
  const paquets: string[] = [];
  for (const detail of item.details ?? []) {
    if ("depot" in detail && typeof detail.depot === "string") {
      depots.add(detail.depot);
    }
    if ("paquet" in detail && typeof detail.paquet === "string") {
      const cible = "cible" in detail && detail.cible ? `→${detail.cible}` : "";
      paquets.push(`${detail.paquet}${cible}`);
      for (const d of detail.depots ?? []) {
        if (d.depot) {
          depots.add(d.depot);
        }
      }
    }
  }
  let niveau: Niveau | null = null;
  if (
    item.niveau === "critique" ||
    item.niveau === "attention" ||
    item.niveau === "decision" ||
    item.niveau === "entretien"
  ) {
    niveau = item.niveau;
  }
  return {
    cle: item.cle ?? null,
    niveau,
    titre: item.titre ?? null,
    n: item.n ?? depots.size,
    depots: [...depots].sort(),
    paquets: paquets.slice(0, 12),
  };
}
