"use client";

import { useEffect, useState } from "react";
import type { ToastDetail } from "@/lib/client-api";

interface Toast extends ToastDetail { id: number }

export function ToastViewport() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    function receive(event: Event) {
      const detail = (event as CustomEvent<ToastDetail>).detail;
      const id = Date.now() + Math.random();
      setToasts((current) => [...current.slice(-3), { ...detail, id }]);
      window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 5000);
    }
    window.addEventListener("simsan:toast", receive);
    return () => window.removeEventListener("simsan:toast", receive);
  }, []);

  return <div className="toast-viewport" aria-live="polite" aria-atomic="false">
    {toasts.map((toast) => <div className={`toast toast-${toast.type}`} role={toast.type === "error" ? "alert" : "status"} key={toast.id}>
      <span className="toast-icon" aria-hidden="true">{toast.type === "error" ? "!" : toast.type === "warning" ? "i" : "✓"}</span>
      <div><strong>{toast.type === "error" ? "Something went wrong" : toast.type === "warning" ? "Completed with an issue" : "Done"}</strong><p>{toast.message}</p></div>
      <button type="button" aria-label="Dismiss notification" onClick={() => setToasts((current) => current.filter((item) => item.id !== toast.id))}>×</button>
    </div>)}
  </div>;
}
