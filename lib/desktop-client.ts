// Компьютерийн апп (desktop/, Electron) дотор нээгдсэн эсэх — апп preload-оор window.zkhDesktop-ийг өгдөг. Тэнд Web Push
// байхгүй (мэдэгдлийг апп өөрөө сервертэй холболтоор авна), «утсандаа суулгах» заавар хэрэггүй. Зөвхөн хөтөч дээр.
export type DesktopBridge = { version: string; platform: string };

export function desktopApp(): DesktopBridge | null {
  if (typeof window === "undefined") return null;
  return (window as Window & { zkhDesktop?: DesktopBridge }).zkhDesktop ?? null;
}

/**
 * Аппын хуудсанд ирэх мессеж: утсанд service worker-ээс, компьютерийн аппад preload-оос (window.postMessage
 * { zkhDesktop: ... }) — мэдэгдэл дарсан ({ type: "open", url }), улаан дохио ({ type: "alarm" }).
 */
export function onAppMessage(handler: (data: { type?: unknown; url?: unknown } | null) => void): () => void {
  const fromWorker = (e: MessageEvent) => handler(e.data ?? null);
  const fromDesktop = (e: MessageEvent) => {
    if (e.source !== window || e.origin !== window.location.origin) return;
    const data = e.data as { zkhDesktop?: { type?: unknown; url?: unknown } } | null;
    if (data && typeof data === "object" && data.zkhDesktop) handler(data.zkhDesktop);
  };
  navigator.serviceWorker?.addEventListener("message", fromWorker);
  window.addEventListener("message", fromDesktop);
  return () => {
    navigator.serviceWorker?.removeEventListener("message", fromWorker);
    window.removeEventListener("message", fromDesktop);
  };
}
