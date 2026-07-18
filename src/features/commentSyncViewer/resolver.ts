import { normalizeSnippet } from "@/features/commentSyncViewer/parser";
import type {
  AnnotationInput,
  CodeModel,
  ParsedComments,
  ResolutionResult,
  ResolvedAnnotation
} from "@/features/commentSyncViewer/types";

export function createCodeModel(codeText: string): CodeModel {
  const lines = codeText.split(/\r?\n/);
  return {
    lines,
    normalized: lines.map((line) => normalizeSnippet(line))
  };
}

function normalizeLoose(value: string): string {
  return normalizeSnippet(value)
    .replace(/[“”]/g, "\"")
    .replace(/[‘’]/g, "'")
    .replace(/["']/g, "\"")
    .replace(/;+\s*$/, "")
    .replace(/\s*([(){}[\],])\s*/g, "$1")
    .trim();
}

function tokenize(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^a-z0-9_]+/g)
    .map((token) => token.trim())
    .filter((token) => token.length > 0);
}

function scoreLooseSimilarity(snippet: string, candidate: string): number {
  if (!snippet || !candidate) {
    return 0;
  }

  if (snippet === candidate) {
    return 1;
  }

  const snippetTokens = tokenize(snippet);
  const candidateTokens = tokenize(candidate);
  if (snippetTokens.length === 0 || candidateTokens.length === 0) {
    return 0;
  }

  const snippetSet = new Set(snippetTokens);
  const candidateSet = new Set(candidateTokens);
  let intersection = 0;
  for (const token of snippetSet) {
    if (candidateSet.has(token)) {
      intersection += 1;
    }
  }

  const union = new Set([...snippetSet, ...candidateSet]).size;
  const tokenScore = union > 0 ? intersection / union : 0;
  const lengthScore = 1 - Math.abs(snippet.length - candidate.length) / Math.max(snippet.length, candidate.length, 1);
  const containsBonus = snippet.includes(candidate) || candidate.includes(snippet) ? 0.12 : 0;

  return Math.min(1, tokenScore * 0.72 + lengthScore * 0.28 + containsBonus);
}

function resolveSingleAnnotation(annotation: AnnotationInput, codeModel: CodeModel): ResolvedAnnotation {
  const { codeSnippet, originalLine } = annotation;
  const normalizedSnippet = normalizeSnippet(codeSnippet);
  if (!normalizedSnippet) {
    return {
      ...annotation,
      status: "separator",
      resolvedLine: null,
      confidence: 0
    };
  }

  const inBounds = originalLine !== null && originalLine >= 1 && originalLine <= codeModel.lines.length;
  if (inBounds && originalLine !== null) {
    const candidate = codeModel.normalized[originalLine - 1] ?? "";
    const exact = candidate === normalizedSnippet;
    const whitespaceInsensitive = candidate.replace(/\s+/g, "") === normalizedSnippet.replace(/\s+/g, "");
    if (exact || whitespaceInsensitive) {
      return {
        ...annotation,
        status: "matched",
        resolvedLine: originalLine,
        matchMethod: "lineHint",
        confidence: exact ? 1 : 0.96
      };
    }
  }

  const exactIndices: number[] = [];
  for (let index = 0; index < codeModel.normalized.length; index += 1) {
    if (codeModel.normalized[index] === normalizedSnippet) {
      exactIndices.push(index + 1);
    }
  }

  if (exactIndices.length > 0) {
    let chosen = exactIndices[0];
    if (originalLine !== null) {
      chosen = exactIndices.reduce((best, current) =>
        Math.abs(current - originalLine) < Math.abs(best - originalLine) ? current : best
      );
    }

    return {
      ...annotation,
      status: "matched",
      resolvedLine: chosen,
      matchMethod: "exactSearch",
      confidence: 0.93,
      remappedFromLine: originalLine !== null && originalLine !== chosen ? originalLine : undefined
    };
  }

  const looseSnippet = normalizeLoose(normalizedSnippet);
  let bestLine: number | null = null;
  let bestScore = 0;
  for (let index = 0; index < codeModel.normalized.length; index += 1) {
    const candidate = normalizeLoose(codeModel.normalized[index]);
    const score = scoreLooseSimilarity(looseSnippet, candidate);
    if (score > bestScore) {
      bestScore = score;
      bestLine = index + 1;
    } else if (score === bestScore && bestLine !== null && originalLine !== null) {
      const currentLine = index + 1;
      if (Math.abs(currentLine - originalLine) < Math.abs(bestLine - originalLine)) {
        bestLine = currentLine;
      }
    }
  }

  if (bestLine !== null && bestScore >= 0.75) {
    return {
      ...annotation,
      status: "matched",
      resolvedLine: bestLine,
      matchMethod: "looseSearch",
      confidence: bestScore,
      remappedFromLine: originalLine !== null && originalLine !== bestLine ? originalLine : undefined
    };
  }

  return {
    ...annotation,
    status: "unmatched",
    resolvedLine: null,
    confidence: 0
  };
}

export function resolveAnnotations(parsedComments: ParsedComments, codeModel: CodeModel): ResolutionResult {
  const resolvedWithOrder = parsedComments.annotations.map((annotation, index) => ({
    annotation: resolveSingleAnnotation(annotation, codeModel),
    index
  }));

  const matched = resolvedWithOrder
    .filter((entry) => entry.annotation.status === "matched" && entry.annotation.resolvedLine !== null)
    .sort((a, b) => {
      const left = a.annotation.resolvedLine ?? Number.MAX_SAFE_INTEGER;
      const right = b.annotation.resolvedLine ?? Number.MAX_SAFE_INTEGER;
      if (left !== right) {
        return left - right;
      }
      return a.index - b.index;
    });

  const matchedByIndex = new Map<number, number>();
  for (const entry of matched) {
    matchedByIndex.set(entry.index, entry.annotation.resolvedLine ?? Number.MAX_SAFE_INTEGER);
  }

  const withSortKey = resolvedWithOrder.map((entry) => {
    if (entry.annotation.status === "matched") {
      return { ...entry, sortKey: entry.annotation.resolvedLine ?? Number.MAX_SAFE_INTEGER };
    }

    if (entry.annotation.status === "separator") {
      let nextMatchedLine: number | undefined;
      for (let index = entry.index + 1; index < resolvedWithOrder.length; index += 1) {
        if (matchedByIndex.has(index)) {
          nextMatchedLine = matchedByIndex.get(index);
          break;
        }
      }

      return {
        ...entry,
        sortKey: nextMatchedLine !== undefined ? nextMatchedLine - 0.01 : Number.MAX_SAFE_INTEGER - 1
      };
    }

    return {
      ...entry,
      sortKey: Number.MAX_SAFE_INTEGER
    };
  });

  withSortKey.sort((a, b) => {
    if (a.sortKey !== b.sortKey) {
      return a.sortKey - b.sortKey;
    }
    return a.index - b.index;
  });

  const resolved = withSortKey.map((entry) => entry.annotation);
  return {
    resolved,
    stats: {
      matched: resolved.filter((annotation) => annotation.status === "matched").length,
      unmatched: resolved.filter((annotation) => annotation.status === "unmatched").length,
      separator: resolved.filter((annotation) => annotation.status === "separator").length
    }
  };
}
