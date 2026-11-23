"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

type ToastMsg = { id: number; text: string; tone?: "ok" | "error"; action?: { label: string; run: () => void } };
const Ctx = createContext<(t: Omit<ToastMsg, "id">) => void>(() => {});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastMsg | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const show = useCallback((t: Omit<ToastMsg, "id">) => {
    clearTimeout(timer.current);
    setToast({ ...t, id: Date.now() });
    timer.current = setTimeout(() => setToast(null), t.action ? 6000 : 3500);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <Ctx.Provider value={show}>
      {children}
      <div aria-live="polite">
        {toast && (
          <div key={toast.id} className={`toast ${toast.tone === "error" ? "toast--error" : ""}`} role="status">
            <span>{toast.text}</span>
            {toast.action && (
              <button onClick={() => { toast.action!.run(); setToast(null); }}>{toast.action.label}</button>
            )}
          </div>
        )}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
