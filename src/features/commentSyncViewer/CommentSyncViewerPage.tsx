import { useMemo, useRef, useState } from "react";

import { computeActiveAnnotation } from "@/features/commentSyncViewer/active";
import { CodeViewer, type CodeViewerHandle } from "@/features/commentSyncViewer/CodeViewer";
import { ExplanationPane } from "@/features/commentSyncViewer/ExplanationPane";
import { parseCommentsDocument } from "@/features/commentSyncViewer/parser";
import { createCodeModel, resolveAnnotations } from "@/features/commentSyncViewer/resolver";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

function readFileText(file: File): Promise<string> {
  return file.text();
}

export function CommentSyncViewerPage(): React.JSX.Element {
  const codeViewerRef = useRef<CodeViewerHandle | null>(null);
  const [codeFileName, setCodeFileName] = useState<string>("");
  const [commentsFileName, setCommentsFileName] = useState<string>("");
  const [codeText, setCodeText] = useState<string>("");
  const [commentsText, setCommentsText] = useState<string>("");
  const [topVisibleLine, setTopVisibleLine] = useState<number>(1);
  const [followActive, setFollowActive] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | undefined>();

  const model = useMemo(() => {
    if (!codeText) {
      return undefined;
    }

    return createCodeModel(codeText);
  }, [codeText]);

  const parsed = useMemo(() => {
    if (!commentsText) {
      return undefined;
    }

    try {
      return parseCommentsDocument(commentsText);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to parse comments document.";
      return { error: message };
    }
  }, [commentsText]);

  const resolution = useMemo(() => {
    if (!model || !parsed || "error" in parsed) {
      return undefined;
    }
    return resolveAnnotations(parsed, model);
  }, [model, parsed]);

  const activeAnnotation = useMemo(() => {
    if (!resolution) {
      return null;
    }
    return computeActiveAnnotation(resolution.resolved, topVisibleLine);
  }, [resolution, topVisibleLine]);

  const onCodeFileChange = async (file?: File): Promise<void> => {
    if (!file) {
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMessage(`Code file exceeds the 5MB limit: ${file.name}`);
      return;
    }

    setIsLoading(true);
    setErrorMessage(undefined);
    try {
      const text = await readFileText(file);
      setCodeFileName(file.name);
      setCodeText(text);
      setTopVisibleLine(1);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to read code file.");
    } finally {
      setIsLoading(false);
    }
  };

  const onCommentsFileChange = async (file?: File): Promise<void> => {
    if (!file) {
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMessage(`Comments file exceeds the 5MB limit: ${file.name}`);
      return;
    }

    setIsLoading(true);
    setErrorMessage(undefined);
    try {
      const text = await readFileText(file);
      setCommentsFileName(file.name);
      setCommentsText(text);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to read comments file.");
    } finally {
      setIsLoading(false);
    }
  };

  const parseError = parsed && "error" in parsed ? parsed.error : undefined;
  const currentError = errorMessage ?? parseError;

  return (
    <section className="csv-page">
      <header className="csv-toolbar">
        <div className="csv-inputs">
          <label className="csv-input-label">
            Code file
            <input
              type="file"
              onChange={(event) => {
                void onCodeFileChange(event.target.files?.[0]);
              }}
            />
          </label>
          <label className="csv-input-label">
            Comments file
            <input
              type="file"
              onChange={(event) => {
                void onCommentsFileChange(event.target.files?.[0]);
              }}
            />
          </label>
        </div>
        <label className="csv-follow-toggle">
          <input
            type="checkbox"
            checked={followActive}
            onChange={(event) => setFollowActive(event.target.checked)}
          />
          Follow scroll
        </label>
      </header>

      <div className="csv-status-bar">
        <span>Code: {codeFileName || "none"}</span>
        <span>Comments: {commentsFileName || "none"}</span>
        <span>Top line: {topVisibleLine}</span>
        {"error" in (parsed ?? {}) || !resolution ? (
          <span>Matched 0 / Unmatched 0</span>
        ) : (
          <span>
            Matched {resolution.stats.matched} / Unmatched {resolution.stats.unmatched}
          </span>
        )}
        {"error" in (parsed ?? {}) || !parsed || "error" in parsed ? null : parsed.assignedReviewer ? (
          <span>Reviewer: {parsed.assignedReviewer}</span>
        ) : null}
      </div>

      {isLoading ? <p className="csv-loading">Loading / Parsing...</p> : null}
      {currentError ? <p className="message-error">{currentError}</p> : null}

      <div className="csv-split-layout">
        <section className="csv-pane">
          {model ? (
            <CodeViewer
              ref={codeViewerRef}
              codeLines={model.lines}
              activeLine={activeAnnotation?.resolvedLine ?? null}
              onScrollTopLineChange={setTopVisibleLine}
            />
          ) : (
            <p className="empty-state csv-empty">Upload a code file to start the viewer.</p>
          )}
        </section>
        <section className="csv-pane">
          {resolution ? (
            <ExplanationPane
              annotations={resolution.resolved}
              activeAnnotationId={activeAnnotation?.id ?? null}
              followActive={followActive}
              onSelectAnnotation={(annotation) => {
                if (annotation.resolvedLine) {
                  codeViewerRef.current?.scrollToLine(annotation.resolvedLine);
                }
              }}
            />
          ) : (
            <p className="empty-state csv-empty">Upload comments table file to render explanations.</p>
          )}
        </section>
      </div>
    </section>
  );
}
