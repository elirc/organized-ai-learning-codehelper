import { useMemo } from "react";

import type { LineRange } from "@/types/ui";
import type { ProjectComment } from "@shared/project";

interface CommentsPanelProps {
  activeFilePath?: string;
  comments: ProjectComment[];
  visibleRange?: LineRange;
  onJumpToLine: (line: number) => void;
}

function filterVisibleComments(comments: ProjectComment[], visibleRange?: LineRange): ProjectComment[] {
  if (!visibleRange) {
    return comments.slice(0, 200);
  }

  const visible = comments.filter(
    (comment) =>
      (comment.lineEnd ?? comment.line) >= visibleRange.startLine - 40 &&
      (comment.lineStart ?? comment.line) <= visibleRange.endLine + 40
  );

  if (visible.length > 0) {
    return visible.slice(0, 200);
  }

  return comments.slice(0, 200);
}

export function CommentsPanel(props: CommentsPanelProps): React.JSX.Element {
  const visibleComments = useMemo(
    () => filterVisibleComments(props.comments, props.visibleRange),
    [props.comments, props.visibleRange]
  );

  return (
    <section className="comments-panel">
      <header className="comments-header">
        <strong>Line Comments</strong>
        <span>
          {props.activeFilePath ?? "No file selected"}
          {props.visibleRange ? ` (L${props.visibleRange.startLine}-L${props.visibleRange.endLine})` : ""}
        </span>
      </header>
      <div className="comments-list">
        {visibleComments.length === 0 ? (
          <p className="empty-state">No uploaded comments for the current file or visible lines.</p>
        ) : (
          visibleComments.map((comment) => (
            <button
              key={`${comment.path}:${comment.lineStart ?? comment.line}:${comment.lineEnd ?? comment.line}:${comment.comment.slice(0, 30)}`}
              className={`comment-item severity-${comment.severity ?? "info"}`}
              type="button"
              onClick={() => props.onJumpToLine(comment.lineStart ?? comment.line)}
            >
              <strong>
                {(comment.lineStart ?? comment.line) === (comment.lineEnd ?? comment.line)
                  ? `L${comment.lineStart ?? comment.line}`
                  : `L${comment.lineStart ?? comment.line}-L${comment.lineEnd ?? comment.line}`}
              </strong>
              <span>{comment.comment}</span>
            </button>
          ))
        )}
      </div>
    </section>
  );
}
