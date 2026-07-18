import MonacoEditor from "@monaco-editor/react";
import { useRef } from "react";

import { SUPPORTED_LANGUAGES, type SupportedLanguage } from "@shared/chat";
import { languageLabels } from "@/lib/snippets";

interface EditorPaneProps {
  language: SupportedLanguage;
  code: string;
  onCodeChange: (code: string) => void;
  onLanguageChange: (language: SupportedLanguage) => void;
  onUseSelection: (selection: string) => void;
}

interface MonacoSelectionLike {
  isEmpty?: () => boolean;
}

interface MonacoModelLike {
  getValueInRange: (selection: MonacoSelectionLike) => string;
}

interface MonacoEditorLike {
  getSelection: () => MonacoSelectionLike | null;
  getModel: () => MonacoModelLike | null;
}

function readSelectedCode(editor: MonacoEditorLike | null): string {
  if (!editor) {
    return "";
  }

  const selection = editor.getSelection();
  if (!selection || selection.isEmpty?.()) {
    return "";
  }

  const model = editor.getModel();
  if (!model) {
    return "";
  }

  return model.getValueInRange(selection).trim();
}

export function EditorPane(props: EditorPaneProps): React.JSX.Element {
  const editorRef = useRef<MonacoEditorLike | null>(null);

  const onUseSelectionClick = (): void => {
    const selectedCode = readSelectedCode(editorRef.current);
    if (!selectedCode) {
      return;
    }
    props.onUseSelection(selectedCode);
  };

  return (
    <div className="editor-pane">
      <header className="pane-header">
        <div className="control-group">
          <label htmlFor="language-select">Language</label>
          <select
            id="language-select"
            value={props.language}
            onChange={(event) => props.onLanguageChange(event.target.value as SupportedLanguage)}
          >
            {SUPPORTED_LANGUAGES.map((language) => (
              <option key={language} value={language}>
                {languageLabels[language]}
              </option>
            ))}
          </select>
        </div>
        <button className="ghost-button" type="button" onClick={onUseSelectionClick}>
          Use selection in prompt
        </button>
      </header>
      <div className="editor-container">
        <MonacoEditor
          height="100%"
          language={props.language}
          value={props.code}
          onMount={(editor) => {
            editorRef.current = editor as unknown as MonacoEditorLike;
          }}
          onChange={(value) => props.onCodeChange(value ?? "")}
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            lineNumbersMinChars: 3,
            automaticLayout: true,
            scrollBeyondLastLine: false
          }}
          theme="vs-dark"
        />
      </div>
    </div>
  );
}
