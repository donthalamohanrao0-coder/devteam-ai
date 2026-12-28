export interface Slot {
  startAt: Date;
  endAt: Date;
}

/** Back-to-back slots do not overlap (BR-11). */
export function overlaps(a: Slot, b: Slot): boolean {
  return a.startAt < b.endAt && b.startAt < a.endAt;
}

export function slotFrom(startAt: Date, durationMinutes: number): Slot {
  return { startAt, endAt: new Date(startAt.getTime() + durationMinutes * 60_000) };
}
