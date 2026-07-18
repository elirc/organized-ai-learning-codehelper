import { useEffect, useRef, useState } from "react";

interface WorkspaceLayoutProps {
  editorPane: React.ReactNode;
  chatPane: React.ReactNode;
  splitPercent: number;
  onSplitPercentChange: (next: number) => void;
}

const MOBILE_BREAKPOINT = 900;

export function WorkspaceLayout(props: WorkspaceLayoutProps): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < MOBILE_BREAKPOINT);
  const [mobilePane, setMobilePane] = useState<"editor" | "chat">("editor");

  useEffect(() => {
    const onResize = (): void => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (!isDragging) {
      return undefined;
    }

    const onMouseMove = (event: MouseEvent): void => {
      if (!containerRef.current) {
        return;
      }

      const bounds = containerRef.current.getBoundingClientRect();
      const relative = ((event.clientX - bounds.left) / bounds.width) * 100;
      const clamped = Math.min(80, Math.max(20, relative));
      props.onSplitPercentChange(clamped);
    };

    const onMouseUp = (): void => {
      setIsDragging(false);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [isDragging, props]);

  if (isMobile) {
    return (
      <div className="workspace-mobile" data-testid="workspace-layout">
        <div className="mobile-toggle">
          <button
            className={mobilePane === "editor" ? "toggle-button active" : "toggle-button"}
            onClick={() => setMobilePane("editor")}
            type="button"
          >
            Editor
          </button>
          <button
            className={mobilePane === "chat" ? "toggle-button active" : "toggle-button"}
            onClick={() => setMobilePane("chat")}
            type="button"
          >
            Chat
          </button>
        </div>
        <section className="pane-section" data-testid="editor-pane" hidden={mobilePane !== "editor"}>
          {props.editorPane}
        </section>
        <section className="pane-section" data-testid="chat-pane" hidden={mobilePane !== "chat"}>
          {props.chatPane}
        </section>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="workspace-desktop"
      data-testid="workspace-layout"
      style={{ gridTemplateColumns: `${props.splitPercent}% 8px ${100 - props.splitPercent}%` }}
    >
      <section className="pane-section" data-testid="editor-pane">
        {props.editorPane}
      </section>
      <div
        className="split-handle"
        role="separator"
        aria-label="Resize panes"
        aria-orientation="vertical"
        onMouseDown={() => setIsDragging(true)}
      />
      <section className="pane-section" data-testid="chat-pane">
        {props.chatPane}
      </section>
    </div>
  );
}
