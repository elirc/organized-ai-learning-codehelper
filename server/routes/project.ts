import path from "node:path";

import { Router } from "express";
import JSZip from "jszip";
import multer from "multer";

import { detectLanguageFromPath } from "../../shared/language.js";
import type { ImportProjectResponse, ProjectComment, ProjectFile, UploadedProject } from "../../shared/project.js";
import { createId } from "../utils/id.js";
import type { ProjectStore } from "../services/projectStore.js";
import { normalizeProjectCommentsPayload } from "../validation/project.js";

const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024;
const MAX_FILE_COUNT = 5_000;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: MAX_FILE_COUNT + 2
  }
});

interface CreateProjectRouterOptions {
  store: ProjectStore;
}

function normalizePath(rawPath: string): string | null {
  const unified = rawPath.replaceAll("\\", "/").replace(/^\/+/, "").trim();
  if (!unified || unified.includes("\0")) {
    return null;
  }

  const parts = unified.split("/").filter(Boolean);
  if (parts.length === 0) {
    return null;
  }

  if (parts.some((part) => part === "." || part === "..")) {
    return null;
  }

  return parts.join("/");
}

function isLikelyText(data: Buffer): boolean {
  const sample = data.subarray(0, Math.min(data.length, 8_192));
  let controlCount = 0;
  for (const value of sample.values()) {
    if (value === 0) {
      return false;
    }
    if (value < 9 || (value > 13 && value < 32)) {
      controlCount += 1;
    }
  }

  return controlCount / Math.max(sample.length, 1) < 0.05;
}

function parseCommentsFile(data?: Buffer): ProjectComment[] {
  if (!data) {
    return [];
  }

  const content = data.toString("utf8");
  const parsedRaw = JSON.parse(content) as unknown;
  return normalizeProjectCommentsPayload(parsedRaw);
}

function buildProjectFile(pathname: string, content: string): ProjectFile {
  return {
    path: pathname,
    content,
    language: detectLanguageFromPath(pathname),
    sizeBytes: Buffer.byteLength(content, "utf8")
  };
}

async function parseArchive(archiveBuffer: Buffer): Promise<ProjectFile[]> {
  const zip = await JSZip.loadAsync(archiveBuffer);
  const files = new Map<string, ProjectFile>();

  for (const entry of Object.values(zip.files)) {
    if (entry.dir) {
      continue;
    }

    const normalizedPath = normalizePath(entry.name);
    if (!normalizedPath) {
      continue;
    }

    const buffer = await entry.async("nodebuffer");
    if (buffer.byteLength > MAX_FILE_SIZE_BYTES || !isLikelyText(buffer)) {
      continue;
    }

    files.set(normalizedPath, buildProjectFile(normalizedPath, buffer.toString("utf8")));
  }

  return [...files.values()];
}

function parseUploadedFiles(uploadedFiles: Express.Multer.File[], explicitPaths: string[]): ProjectFile[] {
  const files = new Map<string, ProjectFile>();

  for (const [index, uploadedFile] of uploadedFiles.entries()) {
    const preferredPath = explicitPaths[index];
    const normalizedPath = normalizePath(preferredPath ?? uploadedFile.originalname);
    if (!normalizedPath) {
      continue;
    }

    if (uploadedFile.size > MAX_FILE_SIZE_BYTES || !isLikelyText(uploadedFile.buffer)) {
      continue;
    }

    files.set(normalizedPath, buildProjectFile(normalizedPath, uploadedFile.buffer.toString("utf8")));
  }

  return [...files.values()];
}

function matchComment(comment: ProjectComment, filesByPath: Set<string>): ProjectComment | null {
  const normalizedPath = normalizePath(comment.path);
  if (!normalizedPath || !filesByPath.has(normalizedPath)) {
    return null;
  }

  return {
    ...comment,
    path: normalizedPath
  };
}

export function createProjectRouter(options: CreateProjectRouterOptions): Router {
  const router = Router();

  router.get("/", async (_req, res) => {
    const project = await options.store.get();
    if (!project) {
      return res.status(404).json({ error: "No uploaded project found" });
    }

    return res.json({ project });
  });

  router.delete("/", async (_req, res) => {
    await options.store.clear();
    return res.status(204).send();
  });

  router.post(
    "/import",
    upload.fields([
      { name: "archive", maxCount: 1 },
      { name: "files", maxCount: MAX_FILE_COUNT },
      { name: "comments", maxCount: 1 }
    ]),
    async (req, res) => {
      const fileGroups = (req.files ?? {}) as Record<string, Express.Multer.File[]>;
      const archive = fileGroups.archive?.[0];
      const uploadedFiles = fileGroups.files ?? [];
        const commentsFile = fileGroups.comments?.[0];
        const filePathsRaw =
          typeof req.body === "object" && req.body !== null && "filePaths" in req.body
            ? (req.body as Record<string, unknown>).filePaths
            : undefined;
        const explicitPaths =
          typeof filePathsRaw === "string"
            ? [filePathsRaw]
            : Array.isArray(filePathsRaw)
              ? filePathsRaw.filter((entry): entry is string => typeof entry === "string")
              : [];

      if (!archive && uploadedFiles.length === 0) {
        return res.status(400).json({ error: "Upload either a zip archive or folder files." });
      }

      if (archive && !archive.originalname.toLowerCase().endsWith(".zip")) {
        return res.status(400).json({ error: "Archive upload must be a .zip file." });
      }

      try {
        const files = archive ? await parseArchive(archive.buffer) : parseUploadedFiles(uploadedFiles, explicitPaths);
        if (files.length === 0) {
          return res.status(400).json({ error: "No text files were extracted from upload." });
        }

        const filesByPath = new Set(files.map((file) => file.path));
        const comments = parseCommentsFile(commentsFile?.buffer)
          .map((comment) => matchComment(comment, filesByPath))
          .filter((comment): comment is ProjectComment => Boolean(comment));

        const source: UploadedProject["source"] = archive ? "zip" : "folder";
        const baseName =
          typeof req.body.projectName === "string" && req.body.projectName.trim().length > 0
            ? req.body.projectName.trim().slice(0, 120)
            : archive
              ? path.parse(archive.originalname).name
              : "uploaded-folder";

        const project: UploadedProject = {
          id: createId("project"),
          name: baseName,
          files,
          comments,
          source,
          importedAt: new Date().toISOString()
        };

        await options.store.save(project);

        const response: ImportProjectResponse = {
          project,
          stats: {
            fileCount: files.length,
            commentCount: comments.length
          }
        };

        return res.json(response);
      } catch (error) {
        return res.status(400).json({
          error: "Failed to import project",
          details: error instanceof Error ? error.message : "Unknown import error"
        });
      }
    }
  );

  return router;
}
