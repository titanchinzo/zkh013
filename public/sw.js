// Утсан дээрх аппын service worker: серверээс ирсэн мэдэгдлийг (зарлан мэдээлэл, харуулын сануулга, чатын зурвас,
// мэдээний хяналт, утас бүртгүүлэх хүсэлт) утсан дээр харуулж, дарахад аппын тухайн хэсгийг (эсвэл сайтын хуудсыг) нээнэ.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

// --- Шифрлэгдсэн чатын товч (lib/chat-crypto.ts): сервер зурвасын агуулгыг мэдэхгүй тул мэдэгдэлд энэ төхөөрөмжид
// боосон түлхүүр + шифрлэгдсэн товч ирнэ. Апп IndexedDB-д хадгалсан нууц түлхүүрээр (гаргаж авах боломжгүй) тайлна.
// Тайлж чадахгүй бол серверийн текст («Шинэ зурвас») хэвээр.
const fromB64 = (value) => Uint8Array.from(atob(value), (c) => c.charCodeAt(0));

function deviceKey(userId) {
  return new Promise((resolve) => {
    let request;
    try {
      request = indexedDB.open("zkh013-keys", 1);
    } catch {
      return resolve(null);
    }
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains("keys")) request.result.createObjectStore("keys", { keyPath: "slot" });
    };
    request.onerror = () => resolve(null);
    request.onsuccess = () => {
      try {
        const get = request.result.transaction("keys").objectStore("keys").get("current");
        get.onsuccess = () => resolve(get.result && get.result.me === userId ? get.result.privateKey : null);
        get.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    };
  });
}

async function openSecret(secret) {
  const privateKey = await deviceKey(secret.u);
  if (!privateKey) return null;
  const raw = await crypto.subtle.decrypt({ name: "RSA-OAEP" }, privateKey, fromB64(secret.k));
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(secret.iv) }, key, fromB64(secret.d));
  return `${secret.pre || ""}${new TextDecoder().decode(plain)}`;
}

/** Товчийг 3 секундэд тайлж чадвал түүнийг, үгүй бол серверийн текстийг */
function bodyOf(data) {
  if (!data.secret || !self.crypto?.subtle) return Promise.resolve(data.body || "");
  const fallback = new Promise((resolve) => setTimeout(() => resolve(null), 3000));
  return Promise.race([openSecret(data.secret).catch(() => null), fallback]).then((text) => {
    if (!text) return data.body || "";
    return text.length > 140 ? `${text.slice(0, 140)}…` : text;
  });
}

self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : {};
  const chat = data.kind === "chat";
  // Чатын зурвас, мэдээний хяналт, утас бүртгүүлэх хүсэлт, автобус ойртлоо — бусад аппынх шиг энгийн мэдэгдэл
  const quiet = chat || data.kind === "news" || data.kind === "request" || data.kind === "bus";
  // silent — өмнөх мэдэгдлийг дуугүй шинэчилнэ (илгээгч зурвасаа устгасан г.м); чичиргээ зааж болохгүй
  const silent = data.silent === true;
  // Зарлан мэдээллийн түвшин: улаан — урт, давтсан чичиргээ; ногоон — энгийн мэдэгдэл
  const red = data.level === "red";
  const stays = !quiet && data.level !== "green";
  const vibrate = red
    ? [1000, 300, 1000, 300, 1000, 300, 1000, 300, 1000]
    : stays
      ? [300, 100, 300, 100, 300]
      : [200, 100, 200];
  const tasks = [
    bodyOf(data).then((body) => self.registration.showNotification(data.title || "013 анги", {
      body,
      icon: (chat && data.icon) || "/app-icon-192.png",
      badge: "/app-icon-192.png",
      tag: data.tag,
      renotify: Boolean(data.tag) && !silent,
      silent,
      // Улаан, шар мэдээлэл дарах хүртэл дэлгэц дээр үлдэнэ; бусад нь бусад аппынх шиг өөрөө алга болно
      requireInteraction: stays,
      ...(silent ? {} : { vibrate }),
      timestamp: Date.now(),
      data: { url: data.url || "/app" },
    })),
  ];
  // Аппын дүрс дээрх уншаагүй зурвасын тоо
  if (chat && typeof data.badge === "number" && self.navigator.setAppBadge) {
    tasks.push(self.navigator.setAppBadge(data.badge).catch(() => {}));
  }
  // Апп нээлттэй бол улаан дохиог тэр дор нь дуугаргана (service worker өөрөө дуу гаргаж чадахгүй)
  if (red) {
    tasks.push(
      self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
        for (const w of windows) if (new URL(w.url).pathname === "/app") w.postMessage({ type: "alarm" });
      })
    );
  }
  event.waitUntil(Promise.all(tasks));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/app", self.location.origin);
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      // Сайтын хуудас (хүний нөөцийн «Утасны бүртгэл» г.м) — нээлттэй бол түүн рүү шилжинэ, үгүй бол нээнэ
      if (url.pathname !== "/app") {
        const page = windows.find((w) => new URL(w.url).pathname === url.pathname);
        return page ? page.focus() : self.clients.openWindow(url.href);
      }
      // Апп нээлттэй бол түүн рүү шилжиж, тухайн хэсгийг (жишээ нь чатыг) нээлгэнэ
      const app = windows.find((w) => new URL(w.url).pathname === "/app");
      if (!app) return self.clients.openWindow(url.href);
      app.postMessage({ type: "open", url: url.pathname + url.search });
      return app.focus();
    })
  );
});
