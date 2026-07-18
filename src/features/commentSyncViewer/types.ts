export interface AnnotationInput {
  id: string;
  originalLine: number | null;
  codeCellRaw: string;
  codeSnippet: string;
  explanationRaw: string;
}

export interface ParsedComments {
  assignedReviewer?: string;
  annotations: AnnotationInput[];
}

export interface CodeModel {
  lines: string[];
  normalized: string[];
}

export interface ResolvedAnnotation extends AnnotationInput {
  status: "matched" | "unmatched" | "separator";
  resolvedLine: number | null;
  matchMethod?: "lineHint" | "exactSearch" | "looseSearch";
  confidence?: number;
  remappedFromLine?: number | null;
}

export interface ResolutionResult {
  resolved: ResolvedAnnotation[];
  stats: {
    matched: number;
    unmatched: number;
    separator: number;
  };
}
