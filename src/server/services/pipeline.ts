import { LEAD_STAGES } from "@/types/enums";
import type { Pipeline, PipelineCard } from "@/types/entities";
import { db } from "../db";
import { leadInclude, toLead } from "./serialize";

export async function getPipeline(query: { q?: string; assignedToId?: string }): Promise<Pipeline> {
  const rows = await db.lead.findMany({
    where: {
      archivedAt: null,
      assignedToId: query.assignedToId === "unassigned" ? null : query.assignedToId,
      ...(query.q
        ? { OR: [{ fullName: { contains: query.q } }, { code: { contains: query.q } }] }
        : {}),
    },
    include: leadInclude,
    orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
  });
  const cards: PipelineCard[] = rows.map(toLead).map((lead) => ({
    id: lead.id,
    code: lead.code,
    fullName: lead.fullName,
    stage: lead.stage,
    minBudget: lead.minBudget,
    maxBudget: lead.maxBudget,
    propertyType: lead.propertyType,
    source: lead.source,
    assignedTo: lead.assignedTo,
    closedDealValue: lead.closedDealValue,
    nextFollowUp: lead.nextFollowUp,
  }));
  return {
    columns: LEAD_STAGES.map((stage) => {
      const leads = cards.filter((card) => card.stage === stage);
      const value = leads.reduce(
        (sum, card) =>
          sum + ((stage === "CLOSED_WON" ? card.closedDealValue : card.maxBudget) ?? 0),
        0,
      );
      return { stage, count: leads.length, value, leads };
    }),
  };
}
