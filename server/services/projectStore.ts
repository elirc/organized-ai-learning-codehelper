import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import type { UploadedProject } from "../../shared/project.js";

export interface ProjectStore {
  get: () => Promise<UploadedProject | null>;
  save: (project: UploadedProject) => Promise<void>;
  clear: () => Promise<void>;
}

export class FileProjectStore implements ProjectStore {
  private readonly filePath: string;

  constructor(baseDir: string = process.cwd()) {
    this.filePath = path.join(baseDir, "data", "uploaded-project.json");
  }

  async get(): Promise<UploadedProject | null> {
    try {
      const content = await readFile(this.filePath, "utf8");
      return JSON.parse(content) as UploadedProject;
    } catch {
      return null;
    }
  }

  async save(project: UploadedProject): Promise<void> {
    await mkdir(path.dirname(this.filePath), { recursive: true });
    await writeFile(this.filePath, JSON.stringify(project), "utf8");
  }

  async clear(): Promise<void> {
    await rm(this.filePath, { force: true });
  }
}
