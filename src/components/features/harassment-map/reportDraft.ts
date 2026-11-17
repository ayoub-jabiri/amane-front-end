import type { SnappedPosition } from "@/types";

export interface ReportDraft {
  position: SnappedPosition;
  label?: string;
}

// Module memory only: the snapped position travels from the map to /map/report during a
// client-side navigation and is never put in the URL, storage or history state.
let draft: ReportDraft | null = null;

export function setReportDraft(next: ReportDraft) {
  draft = next;
}

export function peekReportDraft() {
  return draft;
}

export function clearReportDraft() {
  draft = null;
}
