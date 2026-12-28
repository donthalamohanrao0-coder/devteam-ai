"use client";

import { formatPhone } from "@/lib/format";
import { zodResolver } from "@hookform/resolvers/zod";
import type { ColumnDef } from "@tanstack/react-table";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useMoney } from "@/components/features/shell/crm-context";
import { FormDialog } from "@/components/features/shell/form";
import { useLeadHref } from "@/components/features/shell/use-detail-links";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable } from "@/components/shared/data-table";
import { FormField } from "@/components/shared/form-field";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/shared/states";
import { ActiveBadge, StageBadge } from "@/components/shared/status-badges";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { useApi } from "@/hooks/use-api";
import { api } from "@/lib/api-client";
import { salespersonCreateSchema, type SalespersonCreateInput } from "@/lib/validation";
import type { Salesperson, SalespersonDetail } from "@/types";

const rate = (value: number | null) => (value === null ? "—" : `${value}%`);

export function TeamView() {
  const { money } = useMoney();
  const list = useApi<Salesperson[]>("/api/team");
  const [editing, setEditing] = useState<Salesperson | "new" | null>(null);
  const [toggling, setToggling] = useState<Salesperson | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);

  const number = (
    id: string,
    header: string,
    value: (person: Salesperson) => string | number,
  ): ColumnDef<Salesperson> => ({
    id,
    header,
    meta: { align: "right" },
    cell: ({ row }) => value(row.original),
  });

  const columns: ColumnDef<Salesperson>[] = [
    {
      id: "name",
      header: "Salesperson",
      meta: { className: "whitespace-nowrap" },
      cell: ({ row }) => (
        <>
          <button
            type="button"
            className="text-left font-medium hover:underline"
            onClick={() => setViewing(row.original.id)}
          >
            {row.original.name}
          </button>
          <p className="text-xs text-muted-foreground">{row.original.jobTitle}</p>
        </>
      ),
    },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => <ActiveBadge active={row.original.isActive} />,
    },
    number("assigned", "Assigned", (p) => p.stats.assignedLeads),
    number("open", "Open", (p) => p.stats.openLeads),
    number("won", "Won", (p) => p.stats.closedWon),
    number("lost", "Lost", (p) => p.stats.closedLost),
    number("rate", "Conversion", (p) => rate(p.stats.conversionRate)),
    number("value", "Closed deal value", (p) => money(p.stats.closedValue)),
    number("overdue", "Overdue", (p) => p.stats.overdueFollowUps),
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" onClick={() => setEditing(row.original)}>
            Edit
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setToggling(row.original)}>
            {row.original.isActive ? "Deactivate" : "Activate"}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Team"
        description="All-time figures for each salesperson."
        actions={
          <Button onClick={() => setEditing("new")}>
            <Plus aria-hidden />
            Add salesperson
          </Button>
        }
      />
      <DataTable
        caption="Salespeople"
        columns={columns}
        data={list.data ?? []}
        getRowId={(person) => person.id}
        loading={!list.data && !list.error}
        error={list.error?.message}
        onRetry={list.reload}
        empty={<EmptyState title="No salespeople yet" />}
      />
      {editing ? (
        <PersonDialog
          person={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {viewing ? <PersonDrawer id={viewing} onClose={() => setViewing(null)} /> : null}
      <ConfirmDialog
        open={toggling !== null}
        onOpenChange={(open) => {
          if (!open) setToggling(null);
        }}
        title={`${toggling?.isActive ? "Deactivate" : "Activate"} ${toggling?.name ?? ""}?`}
        description={
          toggling?.isActive
            ? "They cannot receive new assignments. Existing leads stay until reassigned."
            : "They can receive new assignments again."
        }
        confirmLabel={toggling?.isActive ? "Deactivate" : "Activate"}
        destructive={toggling?.isActive}
        onConfirm={async () => {
          if (!toggling) return;
          await api.patch(`/api/team/${toggling.id}`, { isActive: !toggling.isActive });
          toast.success(`${toggling.name} ${toggling.isActive ? "deactivated" : "activated"}`);
        }}
      />
    </>
  );
}

function PersonDialog({ person, onClose }: { person?: Salesperson; onClose: () => void }) {
  const form = useForm<SalespersonCreateInput>({
    resolver: zodResolver(salespersonCreateSchema, undefined, { raw: true }),
    defaultValues: {
      name: person?.name ?? "",
      email: person?.email ?? "",
      phone: person?.phone ?? "",
      jobTitle: person?.jobTitle ?? "Sales Executive",
    },
  });
  const errors = form.formState.errors;
  const fields = [
    ["name", "Name"],
    ["email", "Email"],
    ["phone", "Phone"],
    ["jobTitle", "Job title"],
  ] as const;

  return (
    <FormDialog
      title={person ? `Edit ${person.name}` : "Add salesperson"}
      submitLabel={person ? "Save changes" : "Add salesperson"}
      form={form}
      onClose={onClose}
      onSubmit={async (values) => {
        if (person) await api.patch(`/api/team/${person.id}`, values);
        else await api.post("/api/team", values);
        toast.success(person ? "Salesperson updated" : "Salesperson added", values.name);
        onClose();
      }}
    >
      {fields.map(([name, label]) => (
        <FormField key={name} id={name} label={label} required error={errors[name]?.message}>
          {(control) => <Input {...control} {...form.register(name)} />}
        </FormField>
      ))}
    </FormDialog>
  );
}

function PersonDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const person = useApi<SalespersonDetail>(`/api/team/${id}`);
  const leadHref = useLeadHref();
  const data = person.data;

  return (
    <Drawer
      open
      onOpenChange={onClose}
      title={data?.name ?? "Salesperson"}
      description={
        data ? `${data.jobTitle} · ${formatPhone(data.phone)} · ${data.email}` : undefined
      }
    >
      {person.error ? (
        <ErrorState message={person.error.message} onRetry={person.reload} />
      ) : !data ? (
        <TableSkeleton columns={2} />
      ) : data.leads.length === 0 ? (
        <EmptyState title="No leads assigned" />
      ) : (
        <ul className="divide-y divide-border">
          {data.leads.map((lead) => (
            <li key={lead.id} className="flex items-center justify-between gap-2 py-2">
              <Link
                href={leadHref(lead.id)}
                className="text-[13px] font-medium hover:underline"
                onClick={onClose}
              >
                {lead.fullName}
              </Link>
              <StageBadge stage={lead.stage} />
            </li>
          ))}
        </ul>
      )}
    </Drawer>
  );
}
