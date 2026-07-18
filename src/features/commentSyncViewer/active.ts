import type { ResolvedAnnotation } from "@/features/commentSyncViewer/types";

export function computeActiveAnnotation(
  annotations: ResolvedAnnotation[],
  topVisibleLine: number
): ResolvedAnnotation | null {
  const matched = annotations
    .filter((annotation) => annotation.status === "matched" && annotation.resolvedLine !== null)
    .sort((left, right) => (left.resolvedLine ?? 0) - (right.resolvedLine ?? 0));

  if (matched.length === 0) {
    return null;
  }

  let active = matched[0];
  for (const annotation of matched) {
    const line = annotation.resolvedLine ?? 0;
    if (line <= topVisibleLine) {
      active = annotation;
    } else {
      break;
    }
  }

  return active;
}
