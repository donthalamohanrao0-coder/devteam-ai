# UrbanNest Design System

Owner: emma-design. Direction and rules: `agency/contracts/design-contract.md`.

## Tokens (`src/styles/globals.css`)

| Group | Tailwind names |
|---|---|
| Surfaces | `background`, `card`, `popover`, `sidebar`, `secondary`, `muted`, `accent` |
| Text | `foreground`, `muted-foreground`, `navy`, `accent-foreground` |
| Actions | `primary`, `primary-hover`, `ring` |
| Status fills and dots | `success`, `warning`, `destructive` |
| Status text on tints (AA) | `success-text` on `success-soft`, `warning-text` on `warning-soft`, `destructive-text` on `destructive-soft`, `violet-text` on `violet-soft` |
| Lines | `border`, `border-strong` (controls) |
| Charts | `chart-1` to `chart-8`, `chart-other`, `chart-grid` |
| Elevation | `shadow-overlay` (overlays only) |

Never use `success` or `warning` as small text colour.

## Type, spacing, shape

| Use | Classes |
|---|---|
| Page title | `text-[22px] font-semibold` (`PageHeader`) |
| Metric value | `text-[26px] font-semibold tabular-nums` (`MetricTile`) |
| Section title | `text-sm font-semibold` |
| Body | 14px (set on `body`) |
| Table and dense text | `text-[13px]` |
| Smallest | `text-xs` (12px); nothing smaller |

4px grid. Controls `rounded-lg` (8px), panels `rounded-xl` (12px). Page padding 16px, 24px from 1024px. Gaps between panels 12px.

## Chart colours

Fixed categorical order: blue `#2563eb`, orange `#eb6834`, aqua `#1baf7a`, amber `#eda100`, pink `#e87ba4`, green `#008300`, violet `#4a3aa7`, red `#e34948`. Checked with the dataviz palette validator on white: no failing check. Aqua, amber and pink are below 3:1 against white, so every chart shows a text label or legend and a table view (`ChartPanel`).

Use `chartColorFor(key, allKeys)`, `STAGE_CHART_COLORS` and `PROPERTY_TYPE_CHART_COLORS` so a category keeps its colour across charts. A ninth category folds into "Other".

## Components

### `src/components/ui`

| File | Exports and main props |
|---|---|
| `button` | `Button` (`variant` primary, secondary, ghost, destructive, link; `size` sm, md, lg, icon, icon-sm; `loading`; `type` defaults to button), `buttonVariants()` for links |
| `input` | `Input`, `Textarea`, `Select` (native; `options`, `placeholder`), `Checkbox`, `Label`, `controlClasses` |
| `badge` | `Badge` (`tone` neutral, info, success, warning, danger, violet) |
| `card` | `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter` |
| `dialog` | `Dialog`, `Drawer` (`open`, `onOpenChange`, `title`, `description`, `footer`, `size` sm, md, lg, `dismissible`; Drawer also `side`). Mark the first field `data-autofocus` |
| `dropdown-menu` | `DropdownMenu`, `DropdownMenuTrigger` (Button props), `DropdownMenuContent` (`align`, `label`), `DropdownMenuItem` (`onSelect`, `destructive`), `DropdownMenuLabel`, `DropdownMenuSeparator` |
| `tabs` | `Tabs` (`value`/`defaultValue`, `onValueChange`), `TabsList`, `TabsTrigger`, `TabsContent` |
| `toast` | `toast.success/error/info(title, description?)`, `Toaster` (already in `AppShell`) |
| `table`, `skeleton`, `avatar` | `Table...`, `Skeleton`, `Avatar` (`name`, `size`) |

### `src/components/shared`

| File | Exports and main props |
|---|---|
| `app-shell` | `AppShell` (`children`, `profileName`, `profileRole`): sidebar, top bar, breadcrumbs, lead search, Add lead, footer, toaster |
| `page-header` | `PageHeader` (`title`, `description`, `actions`) |
| `states` | `EmptyState` (`title`, `description`, `action`, `icon`), `ErrorState` (`title`, `message`, `onRetry`), `TableSkeleton`, `CardGridSkeleton` |
| `metric-tile` | `MetricTile` (`label`, `value`, `hint`, `icon`, `href`, `tone`, `loading`) |
| `chart-panel` | `ChartPanel` (`title`, `description`, `table {columns, rows}`, `loading`, `error`, `onRetry`, `isEmpty`, `height`), `ChartTooltip`, `ChartLegend` |
| `chart-theme` | `CHART_COLORS`, `chartColor`, `chartColorFor`, `STAGE_CHART_COLORS`, `PROPERTY_TYPE_CHART_COLORS`, `chartAxisProps`, `chartGridProps` |
| `data-table` | `DataTable` (`columns`, `data`, `caption`, `getRowId`, `loading`, `error`, `onRetry`, `empty`, `sorting`, `onSortingChange`, `onRowClick`, `renderCard`, `pagination`, `maxHeight`) |
| `pagination` | `Pagination` (`page`, `pageSize`, `total`, `totalPages`, `onPageChange`, `onPageSizeChange`) |
| `filters` | `FilterBar`, `SearchInput` (`value`, `onChange`, `label`, `icon={false}` for non-search text filters), `MultiSelectFilter` (`label`, `options`, `value`, `onChange`), `ClearFiltersButton`, `DateRangeFilter` (`value {range, from, to}`, `onChange`) |
| `form-field` | `FormField` (`label`, `error`, `hint`, `required`, `id`, render-prop child), `ErrorSummary` (`errors`, `message`, `focusKey`), `FormSection` |
| `confirm-dialog` | `ConfirmDialog` (`open`, `onOpenChange`, `title`, `description`, `confirmLabel`, `destructive`, `onConfirm`) |
| `status-badges` | `StageBadge`, `PropertyStatusBadge`, `FollowUpStatusBadge`, `VisitStatusBadge`, `ActiveBadge`, and the `*_META` label maps |
| `timeline` | `Timeline`, `TimelineItem` (`type`, `title`, `description`, `timestamp`, `dateTime`) |
| `kanban` | `KanbanBoard` (`label`), `KanbanColumn` (`title`, `count`, `valueLabel`, `value`, `color`, `isOver`, `ref`), `KanbanCard` (`title`, `actions`, `badges`, `details`, `footer`, `isDragging`, plus element props) |
| `month-calendar` | `MonthCalendar` (`month` YYYY-MM, `onMonthChange`, `events`, `onSelectEvent`), `calendarDays(month)` |
| `description-list`, `logo`, `nav-items` | `DescriptionList` (`items`), `LogoMark`, `NAV_ITEMS` |

## Form pattern

```tsx
<FormField id="fullName" label="Full name" required error={errors.fullName?.message}>
  {(control) => <Input {...control} {...register("fullName")} />}
</FormField>
```

In a dialog, give the form an `id` and put `<Button type="submit" form="lead-form" loading={saving}>` in `footer`. Set `dismissible={false}` while saving.

## Responsive

| Width | Behaviour |
|---|---|
| 1280px and up | 240px sidebar, multi-column pages |
| 768 to 1279px | 64px icon rail (expandable), two columns |
| below 768px | navigation drawer, one column, `DataTable` cards via `renderCard`, calendar agenda, Kanban scrolls sideways |

## Property placeholder images

Original SVGs in `public/images/properties/`: `apartment.svg`, `villa.svg`, `independent-house.svg`, `residential-plot.svg`, `commercial.svg` (16:9). `imageRef` holds the public path, for example `/images/properties/villa.svg`.
