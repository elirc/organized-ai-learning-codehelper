import type { AnnotationInput, ParsedComments } from "@/features/commentSyncViewer/types";

const markdownStrongRegex = /\*\*([^*]+)\*\*/g;

function hashStableId(input: string): string {
  let hash = 5381;
  for (let index = 0; index < input.length; index += 1) {
    hash = (hash * 33) ^ input.charCodeAt(index);
  }
  return `ann-${(hash >>> 0).toString(36)}`;
}

export function decodeHtmlEntities(value: string): string {
  const namedEntities: Record<string, string> = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: "\"",
    apos: "'",
    nbsp: " "
  };

  return value.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (_match, entity) => {
    if (entity.startsWith("#x") || entity.startsWith("#X")) {
      const codePoint = Number.parseInt(entity.slice(2), 16);
      return Number.isFinite(codePoint) ? String.fromCodePoint(codePoint) : _match;
    }

    if (entity.startsWith("#")) {
      const codePoint = Number.parseInt(entity.slice(1), 10);
      return Number.isFinite(codePoint) ? String.fromCodePoint(codePoint) : _match;
    }

    return namedEntities[entity] ?? _match;
  });
}

export function stripCodeTags(value: string): string {
  return value.replace(/<\/?code\b[^>]*>/gi, "");
}

export function normalizeSnippet(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function stripMarkdownFormatting(value: string): string {
  return normalizeSnippet(value.replace(markdownStrongRegex, "$1"));
}

function extractAssignedReviewer(lines: string[]): string | undefined {
  for (const line of lines) {
    const match = line.match(/^\s*assigned reviewer\s*:\s*(.+)$/i);
    if (!match) {
      continue;
    }

    return stripMarkdownFormatting(match[1]);
  }

  return undefined;
}

function splitTableRow(row: string): string[] {
  const trimmed = row.trim();
  const withoutEdges = trimmed.replace(/^\|/, "").replace(/\|$/, "");
  const cells = withoutEdges.split("|").map((cell) => cell.trim());
  if (cells.length <= 3) {
    return cells;
  }

  const [lineCell, codeCell, ...rest] = cells;
  return [lineCell, codeCell, rest.join("|").trim()];
}

function isSeparatorRow(cells: string[]): boolean {
  if (cells.length === 0) {
    return false;
  }

  return cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function findTableHeaderIndex(lines: string[]): number {
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line.includes("|")) {
      continue;
    }

    const headers = splitTableRow(line).map((cell) => cell.toLowerCase().replace(/\s+/g, " ").trim());
    if (
      headers.length >= 3 &&
      headers[0].includes("line") &&
      headers[1].includes("code") &&
      headers[2].includes("detailed explanation")
    ) {
      return index;
    }
  }

  return -1;
}

function parseRow(cells: string[], rowIndex: number): AnnotationInput {
  const [lineCellRaw = "", codeCellRaw = "", explanationCellRaw = ""] = cells;
  const lineCell = normalizeSnippet(decodeHtmlEntities(stripCodeTags(lineCellRaw)));
  const codeCell = decodeHtmlEntities(codeCellRaw);
  const explanationCell = decodeHtmlEntities(explanationCellRaw);

  const normalizedCode = normalizeSnippet(stripCodeTags(codeCell));
  const originalLineCandidate = Number.parseInt(lineCell, 10);
  const originalLine = Number.isInteger(originalLineCandidate) ? originalLineCandidate : null;

  const hashInput = `${rowIndex}|${lineCellRaw}|${codeCellRaw}|${explanationCellRaw}`;
  return {
    id: hashStableId(hashInput),
    originalLine,
    codeCellRaw,
    codeSnippet: normalizedCode,
    explanationRaw: explanationCell.trim()
  };
}

export function parseCommentsDocument(input: string): ParsedComments {
  const lines = input.split(/\r?\n/);
  const assignedReviewer = extractAssignedReviewer(lines);
  const headerIndex = findTableHeaderIndex(lines);

  if (headerIndex < 0) {
    throw new Error("Comments document is missing a markdown table with Line | Code | Detailed Explanation headers.");
  }

  const annotations: AnnotationInput[] = [];
  let rowCounter = 0;
  for (let index = headerIndex + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line.includes("|")) {
      if (annotations.length > 0 && line.trim().length > 0) {
        break;
      }
      continue;
    }

    const cells = splitTableRow(line);
    if (cells.length < 3 || isSeparatorRow(cells)) {
      continue;
    }

    annotations.push(parseRow(cells, rowCounter));
    rowCounter += 1;
  }

  if (annotations.length === 0) {
    throw new Error("No annotation rows were found under the comments table.");
  }

  return { assignedReviewer, annotations };
}
