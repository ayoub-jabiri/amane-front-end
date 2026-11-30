import type { z } from "zod";

const warned = new Set<string>();

/**
 * Keeps the items that match `schema` and drops the others, so one malformed backend record never
 * hides the rest. Logs once per `label` per process (without the record itself).
 */
export function validItems<S extends z.ZodType>(items: readonly unknown[], schema: S, label: string): z.infer<S>[] {
  const valid: z.infer<S>[] = [];
  let skipped = 0;
  for (const item of items) {
    const parsed = schema.safeParse(item);
    if (parsed.success) valid.push(parsed.data);
    else skipped++;
  }
  if (skipped && !warned.has(label)) {
    warned.add(label);
    console.warn(`[backend] skipped ${skipped} malformed ${label} (further occurrences are not logged)`);
  }
  return valid;
}
