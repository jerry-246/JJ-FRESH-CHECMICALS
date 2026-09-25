import React, { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { subscribeErrors, reportError, ErrorEntry } from '../../utils/errorBus';

const MAX_TOASTS = 3;
const AUTO_DISMISS_MS = 6000;

export const ErrorToast: React.FC = () => {
  const [toasts, setToasts] = useState<ErrorEntry[]>([]);

  useEffect(() => {
    const handleGlobalError = (event: ErrorEvent) => {
      reportError(event.error || event.message, 'Unexpected error');
    };
    const handleRejection = (event: PromiseRejectionEvent) => {
      reportError(event.reason, 'Background task');
    };
    window.addEventListener('error', handleGlobalError);
    window.addEventListener('unhandledrejection', handleRejection);
    const unsubscribe = subscribeErrors((entry) => {
      setToasts((prev) => [...prev, entry].slice(-MAX_TOASTS));
    });
    return () => {
      window.removeEventListener('error', handleGlobalError);
      window.removeEventListener('unhandledrejection', handleRejection);
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (toasts.length === 0) return;
    const timer = setTimeout(() => {
      setToasts((prev) => prev.slice(1));
    }, AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [toasts]);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-16 lg:bottom-6 left-1/2 -translate-x-1/2 z-[100] w-full max-w-md px-4 space-y-2 pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-start gap-3 bg-red-50 dark:bg-red-900/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-200 rounded-xl p-3 shadow-lg"
        >
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium break-words">{toast.message}</p>
            <p className="text-xs text-red-400 dark:text-red-300/70 mt-0.5 capitalize">
              {toast.source}
            </p>
          </div>
          <button
            onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
            className="shrink-0 p-1 hover:bg-red-100 dark:hover:bg-red-800 rounded-md"
            title="Dismiss"
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
};