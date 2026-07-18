import { useRef } from "react";

export interface FolderFileEntry {
  file: File;
  path: string;
}

interface ImportPanelProps {
  isImporting: boolean;
  projectName: string;
  archiveFile?: File;
  commentsFile?: File;
  folderFiles: FolderFileEntry[];
  onProjectNameChange: (value: string) => void;
  onArchiveSelected: (file?: File) => void;
  onFolderSelected: (files: FolderFileEntry[]) => void;
  onCommentsSelected: (file?: File) => void;
  onImport: () => void;
  onDropFiles: (files: FileList) => void;
  onClearProject: () => void;
}

function toFolderEntries(fileList: FileList): FolderFileEntry[] {
  return [...fileList].map((file) => ({
    file,
    path: file.webkitRelativePath || file.name
  }));
}

export function ImportPanel(props: ImportPanelProps): React.JSX.Element {
  const zipInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const commentsInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <section className="import-panel">
      <div className="import-header">
        <h2>Uploaded Codebase Mode</h2>
        <button className="ghost-button" type="button" onClick={props.onClearProject}>
          Clear uploaded project
        </button>
      </div>
      <p className="import-note">
        Upload a `.zip` archive or drag/select a folder. Upload comments JSON and import to persist on the server.
      </p>
      <div
        className="drop-zone"
        onDragOver={(event) => {
          event.preventDefault();
        }}
        onDrop={(event) => {
          event.preventDefault();
          props.onDropFiles(event.dataTransfer.files);
        }}
      >
        Drag folder, zip, or comments file here
      </div>
      <div className="import-controls">
        <label>
          Project name
          <input
            value={props.projectName}
            onChange={(event) => props.onProjectNameChange(event.target.value)}
            placeholder="my-codebase"
          />
        </label>
        <div className="import-buttons">
          <button className="ghost-button" type="button" onClick={() => zipInputRef.current?.click()}>
            Select zip
          </button>
          <button className="ghost-button" type="button" onClick={() => folderInputRef.current?.click()}>
            Select folder
          </button>
          <button className="ghost-button" type="button" onClick={() => commentsInputRef.current?.click()}>
            Select comments JSON
          </button>
          <button className="primary-button" type="button" onClick={props.onImport} disabled={props.isImporting}>
            {props.isImporting ? "Importing..." : "Import project"}
          </button>
        </div>
      </div>
      <div className="import-summary">
        <span>Archive: {props.archiveFile?.name ?? "none"}</span>
        <span>Folder files: {props.folderFiles.length}</span>
        <span>Comments: {props.commentsFile?.name ?? "none"}</span>
      </div>
      <input
        ref={zipInputRef}
        hidden
        type="file"
        accept=".zip"
        onChange={(event) => props.onArchiveSelected(event.target.files?.[0])}
      />
      <input
        ref={folderInputRef}
        hidden
        type="file"
        multiple
        {...({ webkitdirectory: "true", directory: "true" } as Record<string, string>)}
        onChange={(event) => props.onFolderSelected(event.target.files ? toFolderEntries(event.target.files) : [])}
      />
      <input
        ref={commentsInputRef}
        hidden
        type="file"
        accept=".json,application/json"
        onChange={(event) => props.onCommentsSelected(event.target.files?.[0])}
      />
    </section>
  );
}
