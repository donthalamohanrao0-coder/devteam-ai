"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PropertyFormDialog } from "./property-form-dialog";
import { PropertyImage } from "./property-image";
import { LeadSelect } from "@/components/features/leads/lead-select";
import { useMoney } from "@/components/features/shell/crm-context";
import { errorText } from "@/components/features/shell/form";
import { useLeadHref, usePropertyHref } from "@/components/features/shell/use-detail-links";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DescriptionList } from "@/components/shared/description-list";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/shared/states";
import { PropertyStatusBadge, StageBadge } from "@/components/shared/status-badges";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { useApi } from "@/hooks/use-api";
import { useUrlState } from "@/hooks/use-url-state";
import { api } from "@/lib/api-client";
import { PROPERTY_TYPE_LABELS } from "@/lib/format";
import type { PropertyDetail } from "@/types";

export function PropertyDrawer() {
  const { params } = useUrlState();
  const router = useRouter();
  const href = usePropertyHref();
  const id = params.get("property");
  if (!id) return null;
  return (
    <PropertyPanel key={id} id={id} onClose={() => router.replace(href(null), { scroll: false })} />
  );
}

function PropertyPanel({ id, onClose }: { id: string; onClose: () => void }) {
  const { data: property, error, reload } = useApi<PropertyDetail>(`/api/properties/${id}`);
  const { money } = useMoney();
  const leadHref = useLeadHref();
  const [dialog, setDialog] = useState<"edit" | "archive" | null>(null);
  const [leadId, setLeadId] = useState("");
  const [busy, setBusy] = useState(false);
  const archived = Boolean(property?.archivedAt);

  async function link(action: () => Promise<unknown>, done: string) {
    setBusy(true);
    try {
      await action();
      toast.success(done);
      setLeadId("");
    } catch (cause) {
      toast.error("Could not update the link", errorText(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Drawer
      size="lg"
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={property?.name ?? "Property"}
      description={property ? `${property.code} · ${property.location}` : undefined}
    >
      {error && !property ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : !property ? (
        <TableSkeleton columns={3} />
      ) : (
        <div className="space-y-5">
          <PropertyImage property={property} className="h-44 rounded-lg" />
          <div className="flex flex-wrap items-center gap-2">
            <PropertyStatusBadge status={property.status} />
            {archived ? <span className="text-xs text-muted-foreground">Archived</span> : null}
            <span className="mr-auto" />
            {archived ? null : (
              <>
                <Button size="sm" variant="secondary" onClick={() => setDialog("edit")}>
                  Edit
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setDialog("archive")}>
                  Archive
                </Button>
              </>
            )}
          </div>
          <DescriptionList
            items={[
              { label: "Price", value: money(property.price) },
              { label: "Type", value: PROPERTY_TYPE_LABELS[property.type] },
              { label: "Area", value: `${property.areaSqft.toLocaleString("en-IN")} sq ft` },
              { label: "Builder", value: property.builder },
              { label: "Bedrooms", value: property.bedrooms },
              { label: "Bathrooms", value: property.bathrooms },
              { label: "City", value: property.city },
              { label: "Amenities", value: property.amenities.join(", "), wide: true },
              { label: "Description", value: property.description, wide: true },
            ]}
          />
          <section className="space-y-3">
            <h3 className="text-sm font-semibold">
              Interested leads ({property.interestedLeads.length})
            </h3>
            {archived ? null : (
              <div className="space-y-2">
                <LeadSelect onSelect={(lead) => setLeadId(lead?.id ?? "")} />
                <Button
                  size="sm"
                  disabled={!leadId}
                  loading={busy}
                  onClick={() =>
                    link(
                      () => api.post(`/api/leads/${leadId}/properties`, { propertyId: id }),
                      "Lead linked",
                    )
                  }
                >
                  Link lead
                </Button>
              </div>
            )}
            {property.interestedLeads.length === 0 ? (
              <EmptyState title="No leads linked yet" />
            ) : (
              <ul className="divide-y divide-border">
                {property.interestedLeads.map((lead) => (
                  <li key={lead.id} className="flex flex-wrap items-center gap-2 py-2">
                    <div className="min-w-0 flex-1">
                      <Link
                        href={leadHref(lead.id)}
                        scroll={false}
                        className="text-[13px] font-medium hover:underline"
                      >
                        {lead.fullName}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {lead.assignedTo?.name ?? "Unassigned"}
                      </p>
                    </div>
                    <StageBadge stage={lead.stage} />
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      aria-label={`Unlink ${lead.fullName}`}
                      onClick={() =>
                        link(
                          () => api.delete(`/api/leads/${lead.id}/properties/${id}`),
                          "Lead unlinked",
                        )
                      }
                    >
                      Unlink
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {dialog === "edit" ? (
            <PropertyFormDialog property={property} onClose={() => setDialog(null)} />
          ) : null}
          <ConfirmDialog
            open={dialog === "archive"}
            onOpenChange={(open) => {
              if (!open) setDialog(null);
            }}
            title={`Archive ${property.name}?`}
            description="It is hidden from active lists and cannot be chosen for new site visits."
            confirmLabel="Archive property"
            destructive
            onConfirm={async () => {
              await api.post(`/api/properties/${id}/archive`);
              toast.success("Property archived", property.name);
            }}
          />
        </div>
      )}
    </Drawer>
  );
}
