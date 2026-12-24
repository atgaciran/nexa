"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";

export type ToastType = "success" | "error" | "info" | "warning";

export interface ToastMessage {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType, title?: string) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
  warning: (message: string, title?: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

const TOAST_STYLES: Record<
  ToastType,
  { container: string; badge: string; icon: string; defaultTitle: string }
> = {
  success: {
    container: "bg-emerald-50/95 border-emerald-200 text-emerald-950",
    badge: "bg-emerald-100 text-emerald-700",
    icon: "✓",
    defaultTitle: "Başarılı",
  },
  error: {
    container: "bg-red-50/95 border-red-200 text-red-950",
    badge: "bg-red-100 text-red-700",
    icon: "!",
    defaultTitle: "Hata",
  },
  warning: {
    container: "bg-amber-50/95 border-amber-200 text-amber-950",
    badge: "bg-amber-100 text-amber-700",
    icon: "⚠",
    defaultTitle: "Uyarı",
  },
  info: {
    container: "bg-blue-50/95 border-blue-200 text-blue-950",
    badge: "bg-blue-100 text-blue-700",
    icon: "i",
    defaultTitle: "Bilgi",
  },
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useLanguage();
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = "info", title?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-4), { id, type, title, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4200);
    },
    []
  );

  const success = useCallback((message: string, title?: string) => showToast(message, "success", title), [showToast]);
  const error = useCallback((message: string, title?: string) => showToast(message, "error", title), [showToast]);
  const info = useCallback((message: string, title?: string) => showToast(message, "info", title), [showToast]);
  const warning = useCallback((message: string, title?: string) => showToast(message, "warning", title), [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, success, error, info, warning }}>
      {children}

      {/* Sağ Üst Toast Konteyneri */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed top-4 right-4 z-[100] flex flex-col gap-2.5 w-full max-w-sm pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((toast) => {
          const style = TOAST_STYLES[toast.type];
          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-2xl border shadow-lg backdrop-blur-sm transition-all animate-in fade-in slide-in-from-top-2 ${style.container}`}
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${style.badge}`}
              >
                {style.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold leading-snug">
                  {t(toast.title || style.defaultTitle)}
                </p>
                <p className="text-xs opacity-90 mt-0.5 break-words leading-relaxed">
                  {t(toast.message)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                className="text-xs font-bold opacity-60 hover:opacity-100 px-1 py-0.5 cursor-pointer"
                aria-label="Bildirimi kapat"
              >
                ✕
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
};
