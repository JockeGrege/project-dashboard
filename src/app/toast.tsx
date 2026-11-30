import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ToastContext, type ToastFn, type ToastOptions } from "./toast-context";
import styles from "./toast.module.css";

/** Long enough to read the message and reach the button. */
const SHOW_MS = 2400;
const SHOW_WITH_ACTION_MS = 6000;
const FADE_MS = 300;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<
    ({ message: string } & ToastOptions) | null
  >(null);
  const [visible, setVisible] = useState(false);
  const timers = useRef<number[]>([]);

  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const hide = useCallback(() => {
    clear();
    setVisible(false);
    timers.current.push(window.setTimeout(() => setCurrent(null), FADE_MS));
  }, []);

  const toast = useCallback<ToastFn>(
    (message, options = {}) => {
      clear();
      setCurrent({ message, ...options });
      setVisible(true);
      timers.current.push(
        window.setTimeout(
          hide,
          options.action ? SHOW_WITH_ACTION_MS : SHOW_MS,
        ),
      );
    },
    [hide],
  );

  useEffect(() => clear, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {current !== null ? (
        <div
          className={styles.toast}
          data-visible={visible}
          data-action={current.action ? "true" : undefined}
          role="status"
          aria-live="polite"
        >
          <span>{current.message}</span>
          {current.action ? (
            <button
              type="button"
              className={styles.action}
              onClick={() => {
                current.action?.run();
                hide();
              }}
            >
              {current.action.label}
            </button>
          ) : null}
        </div>
      ) : null}
    </ToastContext.Provider>
  );
}
