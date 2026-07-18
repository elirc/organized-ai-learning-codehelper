import MonacoEditor from "@monaco-editor/react";
import { useEffect, useMemo, useRef } from "react";

import { FileTree } from "@/components/FileTree";
import type { LineRange, SelectedCodeContext } from "@/types/ui";
import type { ProjectComment, UploadedProject } from "@shared/project";

interface ProjectEditorPaneProps {
  project?: UploadedProject;
  activeFilePath?: string;
  openFilePaths: string[];
  jumpToLine?: number;
  onFileOpen: (path: string) => void;
  onCodeChange: (path: string, content: string) => void;
  onUseSelection: (context: SelectedCodeContext) => void;
  onVisibleRangeChange: (range: LineRange | undefined) => void;
  commentsForActiveFile: ProjectComment[];
}

interface MonacoRangeLike {
  startLineNumber: number;
  endLineNumber: number;
  isEmpty?: () => boolean;
}

interface MonacoModelLike {
  getValueInRange: (range: MonacoRangeLike) => string;
  getLineCount: () => number;
}

interface MonacoEditorLike {
  getModel: () => MonacoModelLike | null;
  getSelection: () => MonacoRangeLike | null;
  getVisibleRanges: () => MonacoRangeLike[];
  onDidScrollChange: (listener: () => void) => { dispose: () => void };
  deltaDecorations: (oldDecorations: string[], newDecorations: object[]) => string[];
  revealLineInCenter: (line: number) => void;
  setPosition: (position: { lineNumber: number; column: number }) => void;
  focus: () => void;
}

interface MonacoLike {
  Range: new (startLine: number, startColumn: number, endLine: number, endColumn: number) => object;
}

function toLineRange(editor: MonacoEditorLike): LineRange | undefined {
  const visibleRange = editor.getVisibleRanges()[0];
  if (!visibleRange) {
    return undefined;
  }

  return {
    startLine: visibleRange.startLineNumber,
    endLine: visibleRange.endLineNumber
  };
}

export function ProjectEditorPane(props: ProjectEditorPaneProps): React.JSX.Element {
  const editorRef = useRef<MonacoEditorLike | null>(null);
  const monacoRef = useRef<MonacoLike | null>(null);
  const decorationsRef = useRef<string[]>([]);

  const activeFile = useMemo(
    () => props.project?.files.find((file) => file.path === props.activeFilePath),
    [props.activeFilePath, props.project]
  );

  useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) {
      return;
    }

    const model = editor.getModel();
    if (!model) {
      return;
    }

    const maxLine = model.getLineCount();
    const nextDecorations = props.commentsForActiveFile
      .map((comment) => {
        const startLine = Math.max(1, Math.min(comment.lineStart ?? comment.line, maxLine));
        const endLine = Math.max(startLine, Math.min(comment.lineEnd ?? comment.line, maxLine));
        return {
          range: new monaco.Range(startLine, 1, endLine, 1),
          options: {
            isWholeLine: true,
            className: `comment-line-${comment.severity ?? "info"}`,
            glyphMarginClassName: "comment-glyph",
            glyphMarginHoverMessage: [{ value: comment.comment }],
            hoverMessage: [{ value: comment.comment }]
          }
        };
      })
      .slice(0, 2_000);

    decorationsRef.current = editor.deltaDecorations(decorationsRef.current, nextDecorations);
  }, [props.commentsForActiveFile, props.activeFilePath]);

  useEffect(() => {
    if (!props.jumpToLine || !editorRef.current) {
      return;
    }

    editorRef.current.revealLineInCenter(props.jumpToLine);
    editorRef.current.setPosition({ lineNumber: props.jumpToLine, column: 1 });
    editorRef.current.focus();
  }, [props.jumpToLine]);

  const onUseSelection = (): void => {
    if (!editorRef.current || !activeFile) {
      return;
    }

    const selection = editorRef.current.getSelection();
    const model = editorRef.current.getModel();
    if (!selection || !model || selection.isEmpty?.()) {
      return;
    }

    const code = model.getValueInRange(selection).trim();
    if (!code) {
      return;
    }

    props.onUseSelection({
      code,
      filePath: activeFile.path,
      startLine: selection.startLineNumber,
      endLine: selection.endLineNumber
    });
  };

  if (!props.project) {
    return (
      <div className="editor-pane project-editor-empty">
        <p>No project uploaded yet. Use Uploaded Codebase mode controls to import zip/folder and comments.</p>
      </div>
    );
  }

  return (
    <div className="editor-pane project-editor">
      <header className="pane-header">
        <div>
          <strong>{props.project.name}</strong>
          <p className="project-subtitle">
            {props.project.files.length} files, {props.project.comments.length} comments
          </p>
        </div>
        <button className="ghost-button" type="button" onClick={onUseSelection}>
          Use selection in prompt
        </button>
      </header>
      <div className="project-editor-body">
        <FileTree
          filePaths={props.project.files.map((file) => file.path)}
          activeFilePath={props.activeFilePath}
          onSelectFile={props.onFileOpen}
        />
        <section className="project-file-workspace">
          <div className="file-tabs" role="tablist" aria-label="Open files">
            {props.openFilePaths.map((path) => (
              <button
                key={path}
                role="tab"
                className={props.activeFilePath === path ? "file-tab active" : "file-tab"}
                onClick={() => props.onFileOpen(path)}
                type="button"
              >
                {path.split("/").at(-1)}
              </button>
            ))}
          </div>
          <div className="editor-container">
            {activeFile ? (
              <MonacoEditor
                key={activeFile.path}
                height="100%"
                language={activeFile.language}
                value={activeFile.content}
                onMount={(editor, monaco) => {
                  editorRef.current = editor as unknown as MonacoEditorLike;
                  monacoRef.current = monaco as unknown as MonacoLike;

                  props.onVisibleRangeChange(toLineRange(editorRef.current));
                  editorRef.current.onDidScrollChange(() => {
                    if (!editorRef.current) {
                      return;
                    }
                    props.onVisibleRangeChange(toLineRange(editorRef.current));
                  });
                }}
                onChange={(value) => props.onCodeChange(activeFile.path, value ?? "")}
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  lineNumbersMinChars: 3,
                  automaticLayout: true,
                  scrollBeyondLastLine: false,
                  glyphMargin: true
                }}
                theme="vs-dark"
              />
            ) : (
              <p className="empty-state editor-empty">Select a file from the tree.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
