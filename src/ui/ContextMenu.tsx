import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import styles from "./ContextMenu.module.css";

interface ContextMenuProps {
  /** Where the pointer was (viewport px). The menu is kept on screen. */
  x: number;
  y: number;
  label: string;
  onClose: () => void;
  /** Receives `close` so items can dismiss the menu. */
  children: (close: () => void) => ReactNode;
}

const MARGIN = 8;

/**
 * A right-click menu at the pointer: the same panel and items as Popover, but
 * anchored to a point instead of a trigger. Closes on outside click, Escape,
 * scroll or resize, and moves focus to the first item so the keyboard (and the
 * context-menu key) work too.
 */
export function ContextMenu({ x, y, label, onClose, children }: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: x, top: y });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    setPos({
      left: Math.max(MARGIN, Math.min(x, window.innerWidth - width - MARGIN)),
      top: Math.max(MARGIN, Math.min(y, window.innerHeight - height - MARGIN)),
    });
    el.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true });
  }, [x, y]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onClose);
    // Scroll events are delivered on the next frame, so a scroll that happened
    // just before opening (a scroll-into-view) would close the menu at once.
    // Only scrolls after the menu is up count.
    const frame = requestAnimationFrame(() => {
      window.addEventListener("scroll", onClose, true);
    });
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onClose, true);
      window.removeEventListener("resize", onClose);
    };
  }, [onClose]);

  return createPortal(
    <div
      ref={ref}
      className={styles.panel}
      role="menu"
      aria-label={label}
      style={{ left: pos.left, top: pos.top }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children(onClose)}
    </div>,
    document.body,
  );
}
