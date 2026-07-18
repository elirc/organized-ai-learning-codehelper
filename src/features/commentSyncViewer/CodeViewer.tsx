import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from "react";

interface CodeViewerProps {
  codeLines: string[];
  activeLine: number | null;
  onScrollTopLineChange: (topLine: number) => void;
}

export interface CodeViewerHandle {
  scrollToLine: (line: number) => void;
}

const ROW_HEIGHT = 20;
const OVERSCAN = 30;

export const CodeViewer = forwardRef<CodeViewerHandle, CodeViewerProps>(function CodeViewer(props, ref) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(400);

  useImperativeHandle(ref, () => ({
    scrollToLine: (line: number) => {
      if (!containerRef.current) {
        return;
      }

      const clamped = Math.min(props.codeLines.length, Math.max(1, line));
      containerRef.current.scrollTo({
        top: (clamped - 1) * ROW_HEIGHT,
        behavior: "smooth"
      });
    }
  }), [props.codeLines.length]);

  useLayoutEffect(() => {
    if (!containerRef.current) {
      return;
    }

    const observer = new ResizeObserver((entries) => {
      const nextHeight = entries[0]?.contentRect.height;
      if (!nextHeight) {
        return;
      }
      setViewportHeight(nextHeight);
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setScrollTop(0);
    props.onScrollTopLineChange(1);
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
  }, [props.codeLines, props.onScrollTopLineChange]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const lineCount = props.codeLines.length;
  const totalHeight = lineCount * ROW_HEIGHT;
  const startIndex = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const visibleCount = Math.ceil(viewportHeight / ROW_HEIGHT) + OVERSCAN * 2;
  const endIndex = Math.min(lineCount, startIndex + visibleCount);

  const visibleRows = useMemo(
    () =>
      props.codeLines.slice(startIndex, endIndex).map((text, index) => {
        const lineNumber = startIndex + index + 1;
        return { text, lineNumber };
      }),
    [props.codeLines, startIndex, endIndex]
  );

  const onScroll = (): void => {
    if (!containerRef.current) {
      return;
    }

    const nextScrollTop = containerRef.current.scrollTop;
    setScrollTop(nextScrollTop);

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }

    rafRef.current = requestAnimationFrame(() => {
      props.onScrollTopLineChange(Math.floor(nextScrollTop / ROW_HEIGHT) + 1);
      rafRef.current = null;
    });
  };

  return (
    <div className="csv-code-viewer" ref={containerRef} onScroll={onScroll}>
      <div className="csv-code-spacer" style={{ height: `${totalHeight}px` }}>
        <div
          className="csv-code-window"
          style={{
            transform: `translateY(${startIndex * ROW_HEIGHT}px)`
          }}
        >
          {visibleRows.map((row) => (
            <div
              key={row.lineNumber}
              className={props.activeLine === row.lineNumber ? "csv-row active" : "csv-row"}
              style={{ height: `${ROW_HEIGHT}px` }}
            >
              <span className="csv-line-number">{row.lineNumber}</span>
              <pre className="csv-line-text">{row.text || " "}</pre>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});
