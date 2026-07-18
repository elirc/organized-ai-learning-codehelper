import { useEffect, useMemo, useRef } from "react";

import type { ResolvedAnnotation } from "@/features/commentSyncViewer/types";

interface ExplanationPaneProps {
  annotations: ResolvedAnnotation[];
  activeAnnotationId: string | null;
  followActive: boolean;
  onSelectAnnotation: (annotation: ResolvedAnnotation) => void;
}

function renderInlineSafe(text: string): React.ReactNode[] {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).filter((token) => token.length > 0);
  return tokens.map((token, index) => {
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      return (
        <strong key={`strong-${index}`}>
          {token.slice(2, -2)}
        </strong>
      );
    }

    if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      return (
        <code key={`code-${index}`} className="csv-inline-code">
          {token.slice(1, -1)}
        </code>
      );
    }

    return <span key={`text-${index}`}>{token}</span>;
  });
}

function SafeExplanationText(props: { value: string }): React.JSX.Element {
  const lines = props.value.split(/\r?\n/);
  const hasListItems = lines.some((line) => line.trim().startsWith("- "));

  if (!hasListItems) {
    return <p className="csv-explanation-text">{renderInlineSafe(props.value)}</p>;
  }

  return (
    <div className="csv-explanation-text">
      {lines.map((line, index) => {
        const trimmed = line.trim();
        if (trimmed.startsWith("- ")) {
          return (
            <p key={`item-${index}`} className="csv-list-item">
              {renderInlineSafe(trimmed.slice(2))}
            </p>
          );
        }

        if (!trimmed) {
          return <p key={`blank-${index}`} className="csv-list-gap" />;
        }

        return (
          <p key={`text-${index}`}>
            {renderInlineSafe(trimmed)}
          </p>
        );
      })}
    </div>
  );
}

export function ExplanationPane(props: ExplanationPaneProps): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const { matched, separators, unmatched } = useMemo(() => {
    const matchedAnnotations = props.annotations.filter((annotation) => annotation.status === "matched");
    const separatorAnnotations = props.annotations.filter((annotation) => annotation.status === "separator");
    const unmatchedAnnotations = props.annotations.filter((annotation) => annotation.status === "unmatched");
    return { matched: matchedAnnotations, separators: separatorAnnotations, unmatched: unmatchedAnnotations };
  }, [props.annotations]);

  useEffect(() => {
    if (!props.followActive || !props.activeAnnotationId || !containerRef.current) {
      return;
    }

    const element = containerRef.current.querySelector<HTMLElement>(`[data-ann-id="${props.activeAnnotationId}"]`);
    if (!element) {
      return;
    }

    element.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [props.activeAnnotationId, props.followActive]);

  return (
    <div className="csv-explanation-pane" ref={containerRef}>
      {matched.map((annotation) => {
        const isActive = annotation.id === props.activeAnnotationId;
        const label = annotation.resolvedLine === annotation.originalLine || annotation.originalLine === null
          ? undefined
          : "Remapped";

        return (
          <button
            key={annotation.id}
            type="button"
            data-ann-id={annotation.id}
            className={isActive ? "csv-annotation-card active" : "csv-annotation-card"}
            onClick={() => props.onSelectAnnotation(annotation)}
          >
            <header className="csv-annotation-header">
              <span>Line {annotation.resolvedLine}</span>
              <span className="csv-annotation-meta">
                {annotation.matchMethod ?? "matched"}
                {label ? ` • ${label}` : ""}
              </span>
            </header>
            <SafeExplanationText value={annotation.explanationRaw} />
          </button>
        );
      })}

      {separators.map((annotation) => (
        <div key={annotation.id} className="csv-separator-card">
          <span className="csv-separator-line" />
          <SafeExplanationText value={annotation.explanationRaw || "Separator row"} />
        </div>
      ))}

      {unmatched.length > 0 ? <h3 className="csv-unmatched-header">Unmatched Annotations</h3> : null}
      {unmatched.map((annotation) => (
        <article key={annotation.id} className="csv-annotation-card unmatched">
          <header className="csv-annotation-header">
            <span>Unmatched</span>
            <span className="csv-annotation-meta">line hint: {annotation.originalLine ?? "none"}</span>
          </header>
          <SafeExplanationText value={annotation.explanationRaw} />
        </article>
      ))}
    </div>
  );
}
