import type {
  ChatRequest,
  ChatResponse,
  StreamDoneEvent,
  StreamErrorEvent,
  StreamEvent,
  StreamTokenEvent
} from "@shared/chat";
import type { ImportProjectResponse, UploadedProject } from "@shared/project";

interface StreamChatOptions {
  onToken?: (token: string) => void;
  signal?: AbortSignal;
}

export interface ImportProjectRequest {
  projectName?: string;
  archiveFile?: File;
  folderFiles?: Array<{ file: File; path: string }>;
  commentsFile?: File;
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "Unexpected request error";
}

async function parseErrorResponse(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { error?: string; details?: string };
    if (data.error) {
      return data.details ? `${data.error}: ${data.details}` : data.error;
    }
  } catch {
    // Fall through to status text.
  }

  return `Request failed with status ${response.status}`;
}

async function expectJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw new Error(await parseErrorResponse(response));
  }

  return (await response.json()) as T;
}

export async function sendChat(request: ChatRequest, signal?: AbortSignal): Promise<ChatResponse> {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal
  });

  return expectJson<ChatResponse>(response);
}

async function streamChatSse(request: ChatRequest, options: StreamChatOptions): Promise<ChatResponse> {
  const response = await fetch("/api/chat/stream", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal: options.signal
  });

  if (!response.ok) {
    throw new Error(await parseErrorResponse(response));
  }
  if (!response.body) {
    throw new Error("Streaming response body was empty");
  }

  const decoder = new TextDecoder();
  const reader = response.body.getReader();
  let pendingChunk = "";
  let doneResponse: ChatResponse | undefined;

  while (true) {
    const { value, done } = await reader.read();
    if (done) {
      break;
    }

    pendingChunk += decoder.decode(value, { stream: true });
    let separatorIndex = pendingChunk.indexOf("\n\n");

    while (separatorIndex >= 0) {
      const rawEvent = pendingChunk.slice(0, separatorIndex).trim();
      pendingChunk = pendingChunk.slice(separatorIndex + 2);
      separatorIndex = pendingChunk.indexOf("\n\n");

      if (!rawEvent.startsWith("data:")) {
        continue;
      }

      const payload = rawEvent.replace(/^data:\s*/, "");
      const event = JSON.parse(payload) as StreamEvent;

      if (event.type === "token") {
        options.onToken?.((event as StreamTokenEvent).token);
      } else if (event.type === "done") {
        doneResponse = (event as StreamDoneEvent).response;
      } else {
        throw new Error((event as StreamErrorEvent).error);
      }
    }
  }

  if (!doneResponse) {
    throw new Error("Streaming completed without a final response");
  }

  return doneResponse;
}

export async function streamChat(request: ChatRequest, options: StreamChatOptions = {}): Promise<ChatResponse> {
  try {
    return await streamChatSse(request, options);
  } catch (error) {
    if (options.signal?.aborted) {
      throw error;
    }

    const fallback = await sendChat(request, options.signal);
    options.onToken?.(fallback.assistantText);
    return fallback;
  }
}

export async function importProject(request: ImportProjectRequest): Promise<ImportProjectResponse> {
  const formData = new FormData();
  if (request.projectName) {
    formData.set("projectName", request.projectName);
  }

  if (request.archiveFile) {
    formData.append("archive", request.archiveFile, request.archiveFile.name);
  }

  for (const entry of request.folderFiles ?? []) {
    formData.append("files", entry.file, entry.path);
    formData.append("filePaths", entry.path);
  }

  if (request.commentsFile) {
    formData.append("comments", request.commentsFile, request.commentsFile.name);
  }

  const response = await fetch("/api/project/import", {
    method: "POST",
    body: formData
  });

  return expectJson<ImportProjectResponse>(response);
}

export async function fetchStoredProject(): Promise<UploadedProject | undefined> {
  const response = await fetch("/api/project");
  if (response.status === 404) {
    return undefined;
  }

  const payload = await expectJson<{ project: UploadedProject }>(response);
  return payload.project;
}

export async function clearStoredProject(): Promise<void> {
  const response = await fetch("/api/project", { method: "DELETE" });
  if (!response.ok && response.status !== 404) {
    throw new Error(await parseErrorResponse(response));
  }
}

export function asErrorMessage(error: unknown): string {
  return toErrorMessage(error);
}
