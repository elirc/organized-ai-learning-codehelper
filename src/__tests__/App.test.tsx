import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";

import App from "@/App";
import { streamChat } from "@/lib/apiClient";

vi.mock("@monaco-editor/react", () => ({
  default: (props: {
    value: string;
    onChange?: (value: string) => void;
    onMount?: (editor: unknown) => void;
  }) => {
    props.onMount?.({
      getSelection: () => ({
        isEmpty: () => false
      }),
      getModel: () => ({
        getValueInRange: () => "const selected = true;"
      })
    });

    return (
      <textarea
        data-testid="mock-monaco"
        value={props.value}
        onChange={(event) => props.onChange?.(event.target.value)}
      />
    );
  }
}));

vi.mock("@/lib/apiClient", () => ({
  streamChat: vi.fn(async (_request, options?: { onToken?: (token: string) => void }) => {
    options?.onToken?.("Mock assistant response");
    return {
      assistantText: "Mock assistant response",
      metadata: {
        model: "test-model",
        action: "explain",
        language: "typescript",
        latencyMs: 10
      }
    };
  }),
  fetchStoredProject: vi.fn(async () => undefined),
  importProject: vi.fn(),
  clearStoredProject: vi.fn(),
  asErrorMessage: (error: unknown) => (error instanceof Error ? error.message : "Unknown error")
}));

describe("App", () => {
  it("renders split layout", () => {
    render(<App />);

    expect(screen.getByTestId("workspace-layout")).toBeInTheDocument();
    expect(screen.getByTestId("editor-pane")).toBeInTheDocument();
    expect(screen.getByTestId("chat-pane")).toBeInTheDocument();
  });

  it("sends a chat message and updates conversation", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText("Chat message"), "How can I improve this function?");
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(screen.getByText("How can I improve this function?")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText("Mock assistant response")).toBeInTheDocument();
    });
  });

  it("attaches selected code to chat request", async () => {
    const user = userEvent.setup();
    const streamChatMock = vi.mocked(streamChat);
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Use selection in prompt" }));
    expect(screen.getByText(/Selected code attached/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText("Chat message"), "Please explain this");
    await user.click(screen.getByRole("button", { name: "Send" }));

    await waitFor(() => {
      expect(streamChatMock).toHaveBeenCalled();
    });

    expect(streamChatMock.mock.calls.at(-1)?.[0].selectedCode).toBe("const selected = true;");
  });
});
