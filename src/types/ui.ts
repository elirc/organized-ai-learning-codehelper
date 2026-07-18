import type { ChatAction, ChatRole, SupportedLanguage } from "@shared/chat";
import type { UploadedProject } from "@shared/project";

export type AppMode = "live-assistant" | "uploaded-codebase" | "comment-sync-viewer";
export type MessageStatus = "complete" | "streaming" | "error";

export interface UiMessage {
  id: string;
  role: ChatRole;
  content: string;
  status: MessageStatus;
  error?: string;
}

export interface SelectedCodeContext {
  code: string;
  filePath?: string;
  startLine?: number;
  endLine?: number;
}

export interface LineRange {
  startLine: number;
  endLine: number;
}

export interface PersistedState {
  mode: AppMode;
  language: SupportedLanguage;
  action: ChatAction;
  splitPercent: number;
  codeByLanguage: Record<SupportedLanguage, string>;
  selectedContext?: SelectedCodeContext;
  messagesByMode: Record<AppMode, UiMessage[]>;
  activeFilePath?: string;
  openFilePaths: string[];
  heuristicsEnabled: boolean;
}

export interface ProjectViewState {
  project?: UploadedProject;
  activeFilePath?: string;
  openFilePaths: string[];
  visibleRange?: LineRange;
}
