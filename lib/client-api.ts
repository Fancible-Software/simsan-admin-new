export interface ToastDetail { type: "success" | "warning" | "error"; message: string }

let lastToast = { key: "", at: 0 };

export function notify(type: ToastDetail["type"], message: string) {
  if (typeof window === "undefined") return;
  const key = `${type}:${message}`;
  const now = Date.now();
  if (lastToast.key === key && now - lastToast.at < 750) return;
  lastToast = { key, at: now };
  window.dispatchEvent(new CustomEvent<ToastDetail>("simsan:toast", { detail: { type, message } }));
}

export async function api<T = unknown>(url: string, options?: RequestInit): Promise<T> {
  const headers = new Headers(options?.headers);
  if (!(options?.body instanceof FormData) && !headers.has("content-type")) headers.set("content-type", "application/json");
  const response = await fetch(url, { ...options, headers });
  const payload = await response.json().catch(() => ({ message: "Unexpected response" }));
  if (!response.ok || payload.status === false) {
    const message = payload.message || "Request failed";
    if (!(options?.signal?.aborted)) notify("error", message);
    throw new Error(message);
  }
  if ((options?.method || "GET").toUpperCase() !== "GET") notify(payload.toastType === "warning" ? "warning" : "success", payload.message || "Completed successfully");
  return payload.data as T;
}
