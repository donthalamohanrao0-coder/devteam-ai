"use client";

import {
  DndContext,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { ArrowRightLeft } from "lucide-react";
import Link from "next/link";
import { useStageChange } from "./use-stage-change";
import { useMoney, useSalespersonFilterOptions } from "@/components/features/shell/crm-context";
import { useLeadHref } from "@/components/features/shell/use-detail-links";
import { STAGE_CHART_COLORS } from "@/components/shared/chart-theme";
import { FilterBar, SearchInput } from "@/components/shared/filters";
import { KanbanBoard, KanbanCard, KanbanColumn } from "@/components/shared/kanban";
import { PageHeader } from "@/components/shared/page-header";
import { CardGridSkeleton, ErrorState } from "@/components/shared/states";
import { STAGE_META } from "@/components/shared/status-badges";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select } from "@/components/ui/input";
import { useApi } from "@/hooks/use-api";
import { useUrlState } from "@/hooks/use-url-state";
import { withQuery } from "@/lib/api-client";
import { formatDate, PROPERTY_TYPE_LABELS } from "@/lib/format";
import { LEAD_STAGES, type LeadStage, type Pipeline, type PipelineCard } from "@/types";

export function PipelineView() {
  const { params, update } = useUrlState();
  const people = useSalespersonFilterOptions();
  const { money } = useMoney();
  const stage = useStageChange();
  const q = params.get("q") ?? "";
  const assignedToId = params.get("assignedToId") ?? "";
  const board = useApi<Pipeline>(withQuery("/api/pipeline", { q, assignedToId }));
  // A small movement threshold keeps clicks on card links working.
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  function onDragEnd({ active, over }: DragEndEvent) {
    const card = active.data.current?.card as PipelineCard | undefined;
    if (card && over) void stage.move(card, over.id as LeadStage);
  }

  return (
    <>
      <PageHeader
        title="Pipeline"
        description="Drag a card, or use its Move to stage menu."
        actions={
          <FilterBar>
            <SearchInput
              label="Search customers"
              value={q}
              onChange={(value) => update({ q: value })}
            />
            <Select
              aria-label="Salesperson"
              className="w-48"
              value={assignedToId}
              onChange={(event) => update({ assignedToId: event.target.value })}
              options={[{ value: "", label: "All salespeople" }, ...people]}
            />
          </FilterBar>
        }
      />
      {board.error ? (
        <ErrorState message={board.error.message} onRetry={board.reload} />
      ) : !board.data ? (
        <CardGridSkeleton />
      ) : (
        <DndContext id="pipeline" sensors={sensors} onDragEnd={onDragEnd}>
          <KanbanBoard label="Sales pipeline">
            {board.data.columns.map((column) => (
              <Column
                key={column.stage}
                stage={column.stage}
                count={column.count}
                value={money(column.value)}
              >
                {column.leads.map((card) => (
                  <Card
                    key={card.id}
                    card={card}
                    pending={stage.pendingId === card.id}
                    onMove={(next) => stage.move(card, next)}
                  />
                ))}
                {column.leads.length === 0 ? (
                  <p className="px-2 py-6 text-center text-xs text-muted-foreground">No leads</p>
                ) : null}
              </Column>
            ))}
          </KanbanBoard>
        </DndContext>
      )}
      {stage.dialog}
    </>
  );
}

function Column({
  stage,
  count,
  value,
  children,
}: {
  stage: LeadStage;
  count: number;
  value: string;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  return (
    <div ref={setNodeRef} className="flex shrink-0">
      <KanbanColumn
        title={STAGE_META[stage].label}
        count={count}
        value={value}
        valueLabel={
          stage === "CLOSED_WON"
            ? "Closed deal value"
            : stage === "CLOSED_LOST"
              ? "Lost budget"
              : "Budget potential"
        }
        color={STAGE_CHART_COLORS[stage]}
        isOver={isOver}
      >
        {children}
      </KanbanColumn>
    </div>
  );
}

function Card({
  card,
  pending,
  onMove,
}: {
  card: PipelineCard;
  pending: boolean;
  onMove: (stage: LeadStage) => void;
}) {
  const { budget, money } = useMoney();
  const leadHref = useLeadHref();
  const { setNodeRef, listeners, transform, isDragging } = useDraggable({
    id: card.id,
    data: { card },
  });

  return (
    // Only pointer listeners are attached: keyboard users move cards with the menu.
    <div
      ref={setNodeRef}
      {...listeners}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={isDragging ? "relative z-10 cursor-grabbing" : "cursor-grab"}
    >
      <KanbanCard
        aria-busy={pending || undefined}
        isDragging={isDragging}
        title={
          <Link href={leadHref(card.id)} scroll={false} className="hover:underline">
            {card.fullName}
          </Link>
        }
        actions={
          <DropdownMenu>
            <DropdownMenuTrigger
              size="icon-sm"
              variant="ghost"
              aria-label={`Move to stage: ${card.fullName}`}
              disabled={pending}
            >
              <ArrowRightLeft aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent label="Move to stage">
              <DropdownMenuLabel>Move to stage</DropdownMenuLabel>
              {LEAD_STAGES.filter((value) => value !== card.stage).map((value) => (
                <DropdownMenuItem key={value} onSelect={() => onMove(value)}>
                  {STAGE_META[value].label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        }
        details={
          <>
            <p className="font-medium text-foreground tabular-nums">
              {card.stage === "CLOSED_WON"
                ? money(card.closedDealValue)
                : budget(card.minBudget, card.maxBudget)}
            </p>
            <p>{card.assignedTo?.name ?? "Unassigned"}</p>
            <p>
              {card.nextFollowUp
                ? `Follow-up ${formatDate(card.nextFollowUp.dueAt)}`
                : "No follow-up planned"}
            </p>
          </>
        }
        badges={
          <>
            <Badge>{PROPERTY_TYPE_LABELS[card.propertyType]}</Badge>
            <Badge>{card.source.name}</Badge>
          </>
        }
      />
    </div>
  );
}
