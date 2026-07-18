export const COMMENT_SEVERITIES = ["info", "warning", "error"] as const;
export type CommentSeverity = (typeof COMMENT_SEVERITIES)[number];

export interface ProjectComment {
  id?: string;
  path: string;
  line: number;
  lineStart?: number;
  lineEnd?: number;
  comment: string;
  severity?: CommentSeverity;
  tags?: string[];
  threadId?: string;
  author?: string;
  anchors?: {
    before?: string;
    target?: string;
    after?: string;
    targetHash?: string;
  };
  resolved?: boolean;
}

export interface ProjectFile {
  path: string;
  content: string;
  language: string;
  sizeBytes: number;
}

export interface UploadedProject {
  id: string;
  name: string;
  files: ProjectFile[];
  comments: ProjectComment[];
  importedAt: string;
  source: "zip" | "folder";
}

export interface ImportProjectResponse {
  project: UploadedProject;
  stats: {
    fileCount: number;
    commentCount: number;
  };
}
