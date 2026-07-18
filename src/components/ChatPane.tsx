import { CHAT_ACTIONS, type ChatAction } from "@shared/chat";
import { useMemo, useState } from "react";

import type { UiMessage } from "@/types/ui";

interface ChatPaneProps {
  messages: UiMessage[];
  inputValue: string;
  selectedCode: string;
  action: ChatAction;
  isLoading: boolean;
  errorMessage?: string;
  retryAvailable: boolean;
  topContent?: React.ReactNode;
  heuristicsEnabled?: boolean;
  onHeuristicsEnabledChange?: (next: boolean) => void;
  onInputValueChange: (value: string) => void;
  onActionChange: (action: ChatAction) => void;
  onSend: () => void;
  onRetry: () => void;
  onClearConversation: () => void;
  onClearSelectedCode: () => void;
}

const actionLabels: Record<ChatAction, string> = {
  explain: "Explain",
  "find-bugs": "Find bugs",
  refactor: "Refactor",
  "write-tests": "Write tests"
};

export function ChatPane(props: ChatPaneProps): React.JSX.Element {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const selectedPreview = useMemo(() => props.selectedCode.slice(0, 180), [props.selectedCode]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      props.onSend();
    }
  };

  const copyMessage = async (id: string, content: string): Promise<void> => {
    await navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId((current) => (current === id ? null : current)), 1500);
  };

  return (
    <div className="chat-pane">
      <header className="pane-header chat-header">
        <div className="action-bar">
          {CHAT_ACTIONS.map((action) => (
            <button
              key={action}
              type="button"
              className={props.action === action ? "action-button active" : "action-button"}
              onClick={() => props.onActionChange(action)}
            >
              {actionLabels[action]}
            </button>
          ))}
        </div>
        <button className="ghost-button" type="button" onClick={props.onClearConversation}>
          Clear conversation
        </button>
      </header>
      {typeof props.heuristicsEnabled === "boolean" && props.onHeuristicsEnabledChange ? (
        <label className="heuristics-toggle">
          <input
            type="checkbox"
            checked={props.heuristicsEnabled}
            onChange={(event) => props.onHeuristicsEnabledChange?.(event.target.checked)}
          />
          Enable local coding-fundamentals heuristics
        </label>
      ) : null}
      {props.topContent ? <div className="chat-top-content">{props.topContent}</div> : null}

      {props.selectedCode ? (
        <div className="selection-badge">
          <span>Selected code attached: {selectedPreview}</span>
          <button className="text-button" type="button" onClick={props.onClearSelectedCode}>
            Remove
          </button>
        </div>
      ) : null}

      <div className="messages-container" role="log" aria-live="polite">
        {props.messages.length === 0 ? (
          <p className="empty-state">Start by editing code and ask the assistant for help.</p>
        ) : (
          props.messages.map((message) => (
            <article
              key={message.id}
              className={message.role === "assistant" ? "message assistant" : "message user"}
              data-status={message.status}
            >
              <header className="message-header">
                <span>{message.role === "assistant" ? "Assistant" : "You"}</span>
                {message.role === "assistant" && message.content ? (
                  <button className="text-button" type="button" onClick={() => void copyMessage(message.id, message.content)}>
                    {copiedId === message.id ? "Copied" : "Copy"}
                  </button>
                ) : null}
              </header>
              <pre>{message.content || (message.status === "streaming" ? "Thinking..." : "")}</pre>
              {message.status === "error" && message.error ? <p className="message-error">{message.error}</p> : null}
            </article>
          ))
        )}
      </div>

      <div className="composer">
        <textarea
          aria-label="Chat message"
          placeholder="Ask for help with this code..."
          value={props.inputValue}
          onChange={(event) => props.onInputValueChange(event.target.value)}
          onKeyDown={onKeyDown}
          rows={4}
        />
        <div className="composer-actions">
          {props.retryAvailable ? (
            <button className="ghost-button" type="button" onClick={props.onRetry} disabled={props.isLoading}>
              Retry
            </button>
          ) : null}
          <button type="button" className="primary-button" onClick={props.onSend} disabled={props.isLoading}>
            {props.isLoading ? "Sending..." : "Send"}
          </button>
        </div>
        {props.errorMessage ? <p className="message-error global-error">{props.errorMessage}</p> : null}
      </div>
    </div>
  );
}
