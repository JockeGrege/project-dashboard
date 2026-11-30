import { createContext, useContext } from "react";

export interface ToastOptions {
  /** A button in the toast, e.g. Undo. The toast stays up longer when set. */
  action?: { label: string; run: () => void };
}

export type ToastFn = (message: string, options?: ToastOptions) => void;

export const ToastContext = createContext<ToastFn | null>(null);

export function useToast(): ToastFn {
  const fn = useContext(ToastContext);
  if (!fn) throw new Error("useToast must be used within <ToastProvider>.");
  return fn;
}
