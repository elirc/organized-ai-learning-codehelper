import { useCallback, useEffect, useMemo, useState } from "react";

import type { ChatAction, ChatRequest, ConversationEntry, SupportedLanguage } from "@shared/chat";
import type { UploadedProject } from "@shared/project";
import { ChatPane } from "@/components/ChatPane";
import { CommentsPanel } from "@/components/CommentsPanel";
import { EditorPane } from "@/components/EditorPane";
import { ImportPanel, type FolderFileEntry } from "@/components/ImportPanel";
import { ProjectEditorPane } from "@/components/ProjectEditorPane";
import { WorkspaceLayout } from "@/components/WorkspaceLayout";
import { CommentSyncViewerPage } from "@/features/commentSyncViewer/CommentSyncViewerPage";
import {
  asErrorMessage,
  clearStoredProject,
  fetchStoredProject,
  importProject,
  streamChat
} from "@/lib/apiClient";
import { createId } from "@/lib/id";
import { streamOfflineResponse, runOfflineAssistant } from "@/lib/offlineAssistant";
import { createDefaultCodeByLanguage } from "@/lib/snippets";
import { loadState, saveState } from "@/lib/storage";
import type {
  AppMode,
  LineRange,
  PersistedState,
  SelectedCodeContext,
  UiMessage
} from "@/types/ui";

const defaultLanguage: SupportedLanguage = "typescript";
const defaultAction: ChatAction = "explain";
const MAX_UPLOAD_FILE_SIZE_BYTES = 100 * 1024 * 1024;

const defaultMessagesByMode: Record<AppMode, UiMessage[]> = {
  "live-assistant": [],
  "uploaded-codebase": [],
  "comment-sync-viewer": []
};

function normalizeMessages(messages: UiMessage[]): UiMessage[] {
  return messages.map((message) =>
    message.status === "streaming" ? { ...message, status: "complete" } : message
  );
}

function initialState(): PersistedState {
  const stored = loadState();
  if (stored) {
    return stored;
  }

  return {
    mode: "live-assistant",
    language: defaultLanguage,
    action: defaultAction,
    splitPercent: 55,
    selectedContext: undefined,
    codeByLanguage: createDefaultCodeByLanguage(),
    messagesByMode: defaultMessagesByMode,
    openFilePaths: [],
    heuristicsEnabled: true
  };
}

function getCommentsForFile(project: UploadedProject | undefined, filePath: string | undefined) {
  if (!project || !filePath) {
    return [];
  }
  return project.comments
    .filter((comment) => comment.path === filePath)
    .sort((a, b) => (a.lineStart ?? a.line) - (b.lineStart ?? b.line));
}

export default function App(): React.JSX.Element {
  const state = useMemo(() => initialState(), []);
  const [mode, setMode] = useState<AppMode>(state.mode);
  const [language, setLanguage] = useState<SupportedLanguage>(state.language);
  const [action, setAction] = useState<ChatAction>(state.action);
  const [selectedContext, setSelectedContext] = useState<SelectedCodeContext | undefined>(state.selectedContext);
  const [splitPercent, setSplitPercent] = useState(state.splitPercent);
  const [codeByLanguage, setCodeByLanguage] = useState(state.codeByLanguage);
  const [messagesByMode, setMessagesByMode] = useState(state.messagesByMode);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [lastRequestByMode, setLastRequestByMode] = useState<Record<AppMode, ChatRequest | undefined>>({
    "live-assistant": undefined,
    "uploaded-codebase": undefined,
    "comment-sync-viewer": undefined
  });
  const [project, setProject] = useState<UploadedProject | undefined>();
  const [activeFilePath, setActiveFilePath] = useState<string | undefined>(state.activeFilePath);
  const [openFilePaths, setOpenFilePaths] = useState<string[]>(state.openFilePaths);
  const [visibleRange, setVisibleRange] = useState<LineRange | undefined>();
  const [jumpToLine, setJumpToLine] = useState<number | undefined>();
  const [heuristicsEnabled, setHeuristicsEnabled] = useState(state.heuristicsEnabled);

  const [projectName, setProjectName] = useState("");
  const [archiveFile, setArchiveFile] = useState<File | undefined>();
  const [folderFiles, setFolderFiles] = useState<FolderFileEntry[]>([]);
  const [commentsFile, setCommentsFile] = useState<File | undefined>();
  const [isImporting, setIsImporting] = useState(false);

  const currentCode = codeByLanguage[language];
  const currentMessages = messagesByMode[mode] ?? [];
  const activeFile = useMemo(
    () => project?.files.find((file) => file.path === activeFilePath),
    [project, activeFilePath]
  );
  const commentsForActiveFile = useMemo(
    () => getCommentsForFile(project, activeFilePath),
    [project, activeFilePath]
  );

  useEffect(() => {
    void (async () => {
      try {
        const storedProject = await fetchStoredProject();
        if (!storedProject) {
          return;
        }

        setProject(storedProject);
        const defaultPath = state.activeFilePath && storedProject.files.some((file) => file.path === state.activeFilePath)
          ? state.activeFilePath
          : storedProject.files[0]?.path;

        setActiveFilePath(defaultPath);
        setOpenFilePaths((current) => {
          if (!defaultPath) {
            return current;
          }
          const merged = current.filter((entry) => storedProject.files.some((file) => file.path === entry));
          if (!merged.includes(defaultPath)) {
            merged.push(defaultPath);
          }
          return merged.slice(-8);
        });
      } catch {
        // Ignore startup fetch failures and continue with local state.
      }
    })();
  }, [state.activeFilePath]);

  useEffect(() => {
    saveState({
      mode,
      language,
      action,
      splitPercent,
      selectedContext,
      codeByLanguage,
      messagesByMode: {
        "live-assistant": normalizeMessages(messagesByMode["live-assistant"] ?? []),
        "uploaded-codebase": normalizeMessages(messagesByMode["uploaded-codebase"] ?? []),
        "comment-sync-viewer": normalizeMessages(messagesByMode["comment-sync-viewer"] ?? [])
      },
      activeFilePath,
      openFilePaths,
      heuristicsEnabled
    });
  }, [
    mode,
    language,
    action,
    splitPercent,
    selectedContext,
    codeByLanguage,
    messagesByMode,
    activeFilePath,
    openFilePaths,
    heuristicsEnabled
  ]);

  const setCurrentMessages = useCallback(
    (updater: (current: UiMessage[]) => UiMessage[]) => {
      setMessagesByMode((current) => ({
        ...current,
        [mode]: updater(current[mode] ?? [])
      }));
    },
    [mode]
  );

  const buildConversation = useCallback(
    (nextMessage: string): ConversationEntry[] => {
      const history = currentMessages
        .filter((message) => message.status !== "error" && message.content.trim().length > 0)
        .map<ConversationEntry>((message) => ({
          role: message.role,
          content: message.content
        }));

      history.push({ role: "user", content: nextMessage });
      return history.slice(-30);
    },
    [currentMessages]
  );

  const runOnlineRequest = useCallback(
    async (request: ChatRequest, assistantId: string): Promise<void> => {
      const response = await streamChat(request, {
        onToken: (token) => {
          setCurrentMessages((current) =>
            current.map((entry) =>
              entry.id === assistantId ? { ...entry, content: entry.content + token, status: "streaming" } : entry
            )
          );
        }
      });

      setCurrentMessages((current) =>
        current.map((entry) =>
          entry.id === assistantId
            ? {
                ...entry,
                content: response.assistantText,
                status: "complete"
              }
            : entry
        )
      );
    },
    [setCurrentMessages]
  );

  const runOfflineRequest = useCallback(
    async (request: ChatRequest, assistantId: string): Promise<void> => {
      const response = runOfflineAssistant({
        request,
        project,
        activeFile,
        commentsForActiveFile,
        visibleRange,
        heuristicsEnabled
      });

      await streamOfflineResponse(response.assistantText, (token) => {
        setCurrentMessages((current) =>
          current.map((entry) =>
            entry.id === assistantId ? { ...entry, content: `${entry.content}${token}`, status: "streaming" } : entry
          )
        );
      });

      setCurrentMessages((current) =>
        current.map((entry) =>
          entry.id === assistantId ? { ...entry, content: response.assistantText, status: "complete" } : entry
        )
      );
    },
    [project, activeFile, commentsForActiveFile, visibleRange, heuristicsEnabled, setCurrentMessages]
  );

  const runRequest = useCallback(
    async (request: ChatRequest, assistantId: string): Promise<void> => {
      setIsLoading(true);
      setErrorMessage(undefined);

      try {
        if (mode === "uploaded-codebase") {
          await runOfflineRequest(request, assistantId);
        } else {
          await runOnlineRequest(request, assistantId);
        }
      } catch (error) {
        const message = asErrorMessage(error);
        setErrorMessage(message);
        setCurrentMessages((current) =>
          current.map((entry) =>
            entry.id === assistantId
              ? { ...entry, status: "error", error: message, content: entry.content || "Request failed." }
              : entry
          )
        );
      } finally {
        setIsLoading(false);
      }
    },
    [mode, runOfflineRequest, runOnlineRequest, setCurrentMessages]
  );

  const sendMessage = useCallback(async (): Promise<void> => {
    if (isLoading) {
      return;
    }

    const message = inputValue.trim();
    if (!message) {
      return;
    }

    const userId = createId("user");
    const assistantId = createId("assistant");
    const conversation = buildConversation(message);
    const request: ChatRequest = {
      message,
      conversation,
      selectedCode: selectedContext?.code,
      filePath: selectedContext?.filePath,
      selectedRange:
        selectedContext?.startLine && selectedContext?.endLine
          ? {
              startLine: selectedContext.startLine,
              endLine: selectedContext.endLine
            }
          : undefined,
      language: mode === "uploaded-codebase" ? activeFile?.language ?? "plaintext" : language,
      action
    };

    setLastRequestByMode((current) => ({ ...current, [mode]: request }));
    setInputValue("");
    setCurrentMessages((current) => [
      ...current,
      { id: userId, role: "user", content: message, status: "complete" },
      { id: assistantId, role: "assistant", content: "", status: "streaming" }
    ]);

    await runRequest(request, assistantId);
  }, [action, activeFile, buildConversation, inputValue, isLoading, language, mode, runRequest, selectedContext, setCurrentMessages]);

  const retryLast = useCallback(async (): Promise<void> => {
    const lastRequest = lastRequestByMode[mode];
    if (!lastRequest || isLoading) {
      return;
    }

    const assistantId = createId("assistant");
    setCurrentMessages((current) => [...current, { id: assistantId, role: "assistant", content: "", status: "streaming" }]);
    await runRequest(lastRequest, assistantId);
  }, [isLoading, lastRequestByMode, mode, runRequest, setCurrentMessages]);

  const clearConversation = (): void => {
    const confirmed = window.confirm("Clear all chat messages?");
    if (!confirmed) {
      return;
    }

    setCurrentMessages(() => []);
    setErrorMessage(undefined);
    setLastRequestByMode((current) => ({ ...current, [mode]: undefined }));
  };

  const openProjectFile = (path: string): void => {
    setActiveFilePath(path);
    setOpenFilePaths((current) => {
      if (current.includes(path)) {
        return current;
      }
      return [...current, path].slice(-8);
    });
  };

  const onProjectCodeChange = (path: string, content: string): void => {
    setProject((current) => {
      if (!current) {
        return current;
      }

      return {
        ...current,
        files: current.files.map((file) =>
          file.path === path ? { ...file, content, sizeBytes: new TextEncoder().encode(content).length } : file
        )
      };
    });
  };

  const onDropFiles = (fileList: FileList): void => {
    const incoming = [...fileList];
    const nextFolderFiles: FolderFileEntry[] = [];
    let nextArchive: File | undefined = archiveFile;
    let nextComments: File | undefined = commentsFile;

    for (const file of incoming) {
      const lower = file.name.toLowerCase();
      if (!nextArchive && lower.endsWith(".zip")) {
        nextArchive = file;
      } else if (!nextComments && lower.endsWith(".json") && lower.includes("comment")) {
        nextComments = file;
      } else {
        nextFolderFiles.push({
          file,
          path: file.webkitRelativePath || file.name
        });
      }
    }

    if (nextArchive) {
      setArchiveFile(nextArchive);
    }
    if (nextComments) {
      setCommentsFile(nextComments);
    }
    if (nextFolderFiles.length > 0) {
      setFolderFiles((current) => [...current, ...nextFolderFiles]);
    }
  };

  const importUploadedProject = async (): Promise<void> => {
    if (!archiveFile && folderFiles.length === 0) {
      setErrorMessage("Select a zip archive or folder files before importing.");
      return;
    }

    const sizeViolation = [archiveFile, ...folderFiles.map((entry) => entry.file)]
      .filter((file): file is File => Boolean(file))
      .find((file) => file.size > MAX_UPLOAD_FILE_SIZE_BYTES);
    if (sizeViolation) {
      setErrorMessage(`File ${sizeViolation.name} exceeds max file size of 100MB.`);
      return;
    }

    setIsImporting(true);
    setErrorMessage(undefined);
    try {
      const result = await importProject({
        projectName: projectName.trim() || undefined,
        archiveFile,
        folderFiles: archiveFile ? [] : folderFiles,
        commentsFile
      });

      setProject(result.project);
      const firstPath = result.project.files[0]?.path;
      setActiveFilePath(firstPath);
      setOpenFilePaths(firstPath ? [firstPath] : []);
      setMode("uploaded-codebase");
      setArchiveFile(undefined);
      setFolderFiles([]);
      setCommentsFile(undefined);
      setProjectName(result.project.name);
      setSelectedContext(undefined);
    } catch (error) {
      setErrorMessage(asErrorMessage(error));
    } finally {
      setIsImporting(false);
    }
  };

  const clearUploadedProjectState = async (): Promise<void> => {
    const confirmed = window.confirm("Remove uploaded project data from server?");
    if (!confirmed) {
      return;
    }

    try {
      await clearStoredProject();
    } catch {
      // Ignore clear failures and still clear local state.
    }

    setProject(undefined);
    setActiveFilePath(undefined);
    setOpenFilePaths([]);
    setArchiveFile(undefined);
    setFolderFiles([]);
    setCommentsFile(undefined);
    setProjectName("");
    setVisibleRange(undefined);
    setSelectedContext(undefined);
  };

  return (
    <main className="app-shell">
      <header className="app-header">
        <h1>Code Helper Side-by-Side</h1>
        <div className="mode-switch">
          <button
            type="button"
            className={mode === "live-assistant" ? "toggle-button active" : "toggle-button"}
            onClick={() => setMode("live-assistant")}
          >
            Live Assistant
          </button>
          <button
            type="button"
            className={mode === "uploaded-codebase" ? "toggle-button active" : "toggle-button"}
            onClick={() => setMode("uploaded-codebase")}
          >
            Uploaded Codebase
          </button>
          <button
            type="button"
            className={mode === "comment-sync-viewer" ? "toggle-button active" : "toggle-button"}
            onClick={() => setMode("comment-sync-viewer")}
          >
            Comment Sync Viewer
          </button>
        </div>
      </header>

      {mode === "comment-sync-viewer" ? <CommentSyncViewerPage /> : null}

      {mode === "uploaded-codebase" ? (
        <ImportPanel
          isImporting={isImporting}
          projectName={projectName}
          archiveFile={archiveFile}
          commentsFile={commentsFile}
          folderFiles={folderFiles}
          onProjectNameChange={setProjectName}
          onArchiveSelected={(file) => {
            setArchiveFile(file);
            if (file) {
              setFolderFiles([]);
            }
          }}
          onFolderSelected={(files) => {
            setFolderFiles(files);
            if (files.length > 0) {
              setArchiveFile(undefined);
            }
          }}
          onCommentsSelected={setCommentsFile}
          onImport={() => void importUploadedProject()}
          onDropFiles={onDropFiles}
          onClearProject={() => void clearUploadedProjectState()}
        />
      ) : null}

      {mode !== "comment-sync-viewer" ? (
        <WorkspaceLayout
          splitPercent={splitPercent}
          onSplitPercentChange={setSplitPercent}
          editorPane={
            mode === "uploaded-codebase" ? (
              <ProjectEditorPane
                project={project}
                activeFilePath={activeFilePath}
                openFilePaths={openFilePaths}
                jumpToLine={jumpToLine}
                onFileOpen={openProjectFile}
                onCodeChange={onProjectCodeChange}
                onUseSelection={setSelectedContext}
                onVisibleRangeChange={(range) => setVisibleRange(range)}
                commentsForActiveFile={commentsForActiveFile}
              />
            ) : (
              <EditorPane
                language={language}
                code={currentCode}
                onCodeChange={(code) => {
                  setCodeByLanguage((current) => ({ ...current, [language]: code }));
                }}
                onLanguageChange={setLanguage}
                onUseSelection={(selection) =>
                  setSelectedContext({
                    code: selection,
                    filePath: language
                  })
                }
              />
            )
          }
          chatPane={
            <ChatPane
              messages={currentMessages}
              inputValue={inputValue}
              selectedCode={selectedContext?.code ?? ""}
              action={action}
              isLoading={isLoading}
              errorMessage={errorMessage}
              retryAvailable={Boolean(lastRequestByMode[mode])}
              heuristicsEnabled={mode === "uploaded-codebase" ? heuristicsEnabled : undefined}
              onHeuristicsEnabledChange={mode === "uploaded-codebase" ? setHeuristicsEnabled : undefined}
              topContent={
                mode === "uploaded-codebase" ? (
                  <CommentsPanel
                    activeFilePath={activeFilePath}
                    comments={commentsForActiveFile}
                    visibleRange={visibleRange}
                    onJumpToLine={(line) => setJumpToLine(line)}
                  />
                ) : undefined
              }
              onInputValueChange={setInputValue}
              onActionChange={setAction}
              onSend={() => void sendMessage()}
              onRetry={() => void retryLast()}
              onClearConversation={clearConversation}
              onClearSelectedCode={() => setSelectedContext(undefined)}
            />
          }
        />
      ) : null}
    </main>
  );
}
