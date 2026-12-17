import { useEffect, useRef, type ReactNode, type PointerEvent as ReactPointerEvent } from "react";
import { Maximize2, Minimize2, Minus, X, type LucideIcon } from "lucide-react";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface WindowProps {
  title: string;
  icon: LucideIcon;
  rect: Rect;
  z: number;
  focused: boolean;
  maximized: boolean;
  /** Phones get full-screen windows with no dragging. */
  compact: boolean;
  onFocus: () => void;
  onClose: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onRect: (rect: Rect) => void;
  /** Extra class for app-specific chrome (e.g. the TV's dark body). */
  className?: string;
  children: ReactNode;
}

const MIN_W = 300;
const MIN_H = 200;
const TASKBAR = 44;

export default function Window({
  title,
  icon: Icon,
  rect,
  z,
  focused,
  maximized,
  compact,
  onFocus,
  onClose,
  onMinimize,
  onToggleMaximize,
  onRect,
  className = "",
  children,
}: WindowProps) {
  const ref = useRef<HTMLElement>(null);

  // Move keyboard focus into a window when it opens, so Esc and Tab work.
  useEffect(() => {
    if (focused && !ref.current?.contains(document.activeElement)) ref.current?.focus({ preventScroll: true });
  }, [focused]);

  const drag = (mode: "move" | "resize") => (e: ReactPointerEvent) => {
    if (compact || maximized || e.button !== 0) return;
    if (mode === "move" && (e.target as HTMLElement).closest("button")) return;
    e.preventDefault();
    onFocus();
    const px = e.clientX;
    const py = e.clientY;
    const start = { ...rect };
    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);

    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - px;
      const dy = ev.clientY - py;
      const vw = window.innerWidth;
      const vh = window.innerHeight - TASKBAR;
      if (mode === "move") {
        onRect({
          ...start,
          // Always leave a grabbable piece of the title bar on screen.
          x: Math.min(Math.max(start.x + dx, 80 - start.w), vw - 80),
          y: Math.min(Math.max(start.y + dy, 0), vh - 36),
        });
      } else {
        onRect({
          ...start,
          w: Math.max(MIN_W, Math.min(start.w + dx, vw - start.x)),
          h: Math.max(MIN_H, Math.min(start.h + dy, vh - start.y)),
        });
      }
    };
    const up = () => {
      target.removeEventListener("pointermove", move);
      target.removeEventListener("pointerup", up);
      target.removeEventListener("pointercancel", up);
    };
    target.addEventListener("pointermove", move);
    target.addEventListener("pointerup", up);
    target.addEventListener("pointercancel", up);
  };

  const style =
    compact || maximized
      ? { zIndex: z }
      : { zIndex: z, left: rect.x, top: rect.y, width: rect.w, height: rect.h };

  return (
    <section
      ref={ref}
      role="dialog"
      aria-label={title}
      tabIndex={-1}
      className={`win ${focused ? "is-focused" : ""} ${compact || maximized ? "is-max" : ""} ${className}`}
      style={style}
      onPointerDown={onFocus}
    >
      <header className="win-bar" onPointerDown={drag("move")} onDoubleClick={compact ? undefined : onToggleMaximize}>
        <Icon size={15} aria-hidden="true" className="win-bar-icon" />
        <h2 className="win-title">{title}</h2>
        <div className="win-controls">
          <button type="button" aria-label={`Minimise ${title}`} onClick={onMinimize}>
            <Minus size={13} strokeWidth={3} />
          </button>
          {!compact && (
            <button type="button" aria-label={maximized ? `Restore ${title}` : `Maximise ${title}`} onClick={onToggleMaximize}>
              {maximized ? <Minimize2 size={12} strokeWidth={3} /> : <Maximize2 size={12} strokeWidth={3} />}
            </button>
          )}
          <button type="button" className="win-close" aria-label={`Close ${title}`} onClick={onClose}>
            <X size={14} strokeWidth={3} />
          </button>
        </div>
      </header>
      <div className="win-body">{children}</div>
      {!compact && !maximized && <div className="win-grip" aria-hidden="true" onPointerDown={drag("resize")} />}
    </section>
  );
}
