/** Won ÷ (Won + Lost) as a percentage with one decimal; null when nothing has closed. */
export function conversionRate(won: number, lost: number): number | null {
  return won + lost === 0 ? null : Math.round((won / (won + lost)) * 1000) / 10;
}
