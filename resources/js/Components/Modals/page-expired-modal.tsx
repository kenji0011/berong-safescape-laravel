import React, { useState, useEffect } from "react";
import { router } from "@inertiajs/react";
import { RefreshCw } from "lucide-react";
import { useBodyScrollLock } from "@/hooks/use-body-scroll-lock";

export function PageExpiredModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [countdown, setCountdown] = useState(30);

  useBodyScrollLock(isOpen);

  useEffect(() => {
    // 1. Intercept Inertia 419 Page Expired errors
    const removeInvalidListener = router.on("invalid", (event: any) => {
      const status = event.detail.response?.status;
      if (status === 419) {
        event.preventDefault(); // Stop default Inertia error modal
        setIsOpen(true);
      }
    });

    const removeExceptionListener = router.on("exception", (event: any) => {
      const status = event.detail.response?.status || event.detail.exception?.status;
      if (status === 419) {
        setIsOpen(true);
      }
    });

    // 2. Custom window event for Axios / apiFetch 419 responses
    const handleCustomExpired = () => {
      setIsOpen(true);
    };

    window.addEventListener("safescape-session-expired", handleCustomExpired);

    return () => {
      removeInvalidListener();
      removeExceptionListener();
      window.removeEventListener("safescape-session-expired", handleCustomExpired);
    };
  }, []);

  // Countdown timer to auto-refresh after 30 seconds if idle
  useEffect(() => {
    if (!isOpen) return;

    setCountdown(30);
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          window.location.reload();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isOpen]);

  const handleRefresh = () => {
    window.location.reload();
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-expired-title"
      className="fixed inset-0 z-[999999] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 shadow-2xl text-center">
        <div className="mx-auto mb-4 w-11 h-11 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center">
          <RefreshCw className="h-5 w-5" strokeWidth={2} />
        </div>

        <h3
          id="session-expired-title"
          className="text-lg font-bold text-slate-900 dark:text-white tracking-tight"
        >
          Session expired
        </h3>

        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          Refresh the page to continue.
        </p>

        <button
          type="button"
          onClick={handleRefresh}
          className="mt-6 w-full h-11 rounded-xl font-semibold text-sm text-white bg-red-600 hover:bg-red-700 active:scale-[0.985] transition-[background-color,transform] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
        >
          Refresh now
        </button>

        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          Refreshing automatically in {countdown}s
        </p>
      </div>
    </div>
  );
}
