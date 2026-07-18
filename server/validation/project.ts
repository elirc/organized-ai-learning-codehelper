import { z } from "zod";

import { COMMENT_SEVERITIES, type ProjectComment } from "../../shared/project.js";

const projectFileReferenceSchema = z
  .object({
    path: z.string().trim().min(1).max(500),
    sha: z.string().max(200).optional()
  })
  .passthrough();

const rawCommentSchema = z
  .object({
    id: z.string().trim().min(1).max(200).optional(),
    path: z.string().trim().min(1).max(500),
    line: z.number().int().min(1).max(1_000_000).optional(),
    lineStart: z.number().int().min(1).max(1_000_000).optional(),
    lineEnd: z.number().int().min(1).max(1_000_000).optional(),
    comment: z.string().trim().min(1).max(10_000),
    severity: z.enum(COMMENT_SEVERITIES).optional(),
    tags: z.array(z.string().trim().min(1).max(100)).max(20).optional(),
    threadId: z.string().trim().min(1).max(200).optional(),
    author: z.string().trim().min(1).max(200).optional(),
    resolved: z.boolean().optional(),
    anchors: z
      .object({
        before: z.string().max(1_000).optional(),
        target: z.string().max(4_000).optional(),
        after: z.string().max(1_000).optional(),
        targetHash: z.string().max(200).optional()
      })
      .optional()
  })
  .passthrough()
  .superRefine((value, ctx) => {
    const hasLine = typeof value.line === "number";
    const hasRange = typeof value.lineStart === "number" && typeof value.lineEnd === "number";
    if (!hasLine && !hasRange) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Comment must include either line or lineStart/lineEnd."
      });
      return;
    }

    if (hasRange && value.lineEnd !== undefined && value.lineStart !== undefined && value.lineEnd < value.lineStart) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "lineEnd must be greater than or equal to lineStart."
      });
    }
  });

const commentsEnvelopeSchema = z
  .object({
    version: z.union([z.number(), z.string()]).optional(),
    files: z.array(projectFileReferenceSchema).optional(),
    comments: z.array(rawCommentSchema)
  })
  .passthrough();

export const projectCommentsPayloadSchema = z.union([z.array(rawCommentSchema), commentsEnvelopeSchema]);

type RawComment = z.infer<typeof rawCommentSchema>;

function normalizeSingleComment(comment: RawComment): ProjectComment {
  const lineStart = comment.lineStart ?? comment.line ?? 1;
  const lineEnd = comment.lineEnd ?? comment.line ?? lineStart;
  const line = comment.line ?? lineStart;

  return {
    id: comment.id,
    path: comment.path,
    line,
    lineStart,
    lineEnd,
    comment: comment.comment,
    severity: comment.severity,
    tags: comment.tags,
    threadId: comment.threadId,
    author: comment.author,
    resolved: comment.resolved,
    anchors: comment.anchors
  };
}

export function normalizeProjectCommentsPayload(payload: unknown): ProjectComment[] {
  const parsed = projectCommentsPayloadSchema.parse(payload);
  const comments = Array.isArray(parsed) ? parsed : parsed.comments;
  return comments.map(normalizeSingleComment);
}
