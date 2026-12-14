// «013 анги» компьютерийн апп (Windows, Ubuntu). Сайтын /app-ыг (утасны аппын адил) өөрийн цонхонд нээнэ — сайт
// шинэчлэгдэхэд апп ч шинэчлэгдэнэ. Энэ бүрхүүл зөвхөн: цонх, tray (хаахад далд орно), компьютер асахад нээгдэх,
// серверээс мэдэгдэл авах (/api/app/events — Electron-д Web Push байхгүй), шинэ хувилбар гарсныг мэдэгдэх, үндсэн
// хөтчөөр нэвтрэх (Google өөрийн нэвтрэлтийг аппын цонхонд хориглодог).
// Сайт өөрөө хүний нөөцийн зөвшөөрөл, PIN түгжээ, чатыг хариуцна (app/api/app/*).
"use strict";

const { app, BrowserWindow, Menu, Notification, Tray, ipcMain, nativeImage, net, powerMonitor, screen, session, shell } = require("electron");
const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");

const ORIGIN = (process.env.ZKH_DESKTOP_URL || "https://unit013.mn").replace(/\/+$/, "");
const HOME = `${ORIGIN}/app?tab=chat`;
const TITLE = "013 анги";
// Сервер энэ тэмдгээр компьютерийн аппыг танина (lib/device.ts DESKTOP_APP_MARK)
const MARK = `zkh013-desktop/${app.getVersion()}`;
const ICON = path.join(__dirname, "build", "icon.png");
// Windows-ийн tray 16px (өндөр нягтралтай дэлгэцэд tray@2x.png-г Electron өөрөө авна)
const TRAY_ICON = path.join(__dirname, "build", "tray.png");
// Компьютер асахад tray-д далд нээгдэнэ
const HIDDEN = process.argv.includes("--hidden");
const UPDATE_CHECK_MS = 6 * 60 * 60_000;
// ZKH_DESKTOP_DEBUG=1 — серверийн холболтын явцыг консолд (туршилт, оношилгоо)
const debug = process.env.ZKH_DESKTOP_DEBUG ? (...args) => console.log("[zkh-desktop]", ...args) : () => {};

// Туршилтад тусдаа хавтас (cookie, тохиргоо) — суусан аппынхтай холилдохгүй
if (process.env.ZKH_DESKTOP_DATA) app.setPath("userData", process.env.ZKH_DESKTOP_DATA);

let win = null;
let tray = null;
let quitting = false;
let unread = 0;
// Windows-д мэдэгдлийн объектыг санахгүй бол цэвэрлэгдэж, дарахад юу ч болохгүй
const shown = new Set();
// tag-аар (утсан дээрх шиг) — ижил tag-тай шинэ мэдэгдэл хуучнаа орлоно (чат бүр нэг, давтагдах улаан дохио нэг)
const byTag = new Map();

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => showWindow());
  app.whenReady().then(start);
}

// --- Тохиргоо (цонхны хэмжээ, автоматаар нээгдэх) ---

const settingsFile = () => path.join(app.getPath("userData"), "settings.json");

function readSettings() {
  try {
    return JSON.parse(fs.readFileSync(settingsFile(), "utf8"));
  } catch {
    return {};
  }
}

function writeSettings(patch) {
  const next = { ...readSettings(), ...patch };
  try {
    fs.mkdirSync(path.dirname(settingsFile()), { recursive: true });
    fs.writeFileSync(settingsFile(), JSON.stringify(next, null, 2));
  } catch {}
  return next;
}

// --- Сайтын хаяг: зөвхөн өөрийн сайт, нэвтрэлт (Clerk) аппын дотор нээгдэнэ; бусад нь хөтчид ---

const originUrl = new URL(ORIGIN);
const siteDomain = originUrl.hostname.split(".").slice(-2).join(".");

function inside(url) {
  let u;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.origin === originUrl.origin) return true;
  if (u.protocol !== "https:") return false;
  const host = u.hostname;
  // clerk.unit013.mn, accounts.unit013.mn (нэвтрэлт). Туршилтын Clerk (*.accounts.dev) зөвхөн localhost-той ажиллахад —
  // тэнд хэн ч хуудас үүсгэж болох тул жинхэнэ апп дотор (хаягийн мөргүй) нээхгүй.
  if (originUrl.hostname === "localhost" || originUrl.hostname === "127.0.0.1") return host.endsWith(".accounts.dev");
  return host.endsWith(`.${siteDomain}`);
}

function openOutside(url) {
  try {
    const u = new URL(url);
    if (u.protocol === "https:" || u.protocol === "http:" || u.protocol === "mailto:" || u.protocol === "tel:") {
      shell.openExternal(u.href);
    }
  } catch {}
}

// --- Цонх ---

/** Хадгалсан байрлал одоо байгаа дэлгэцүүдийн аль нэг дээр харагдах эсэх (дэлгэц салгасан г.м) */
function onScreen(b) {
  return screen.getAllDisplays().some(({ workArea: a }) =>
    b.x < a.x + a.width - 60 && b.x + b.width > a.x + 60 && b.y >= a.y - 10 && b.y < a.y + a.height - 60
  );
}

// Компьютерийн загвар (сайтын desktop:… — зүүн цэс, чатын жагсаалт ба яриа зэрэгцэнэ) өргөн цонхонд
const LAYOUT = 2;

function createWindow({ show }) {
  const settings = readSettings();
  let saved = settings.bounds;
  if (settings.layout !== LAYOUT) {
    // 1.0.0–1.0.1 утас шиг нарийн (520px) цонхоор нээгддэг байсан — нэг удаа өргөн болгоно
    if (saved && saved.width < 900) saved = undefined;
    writeSettings({ layout: LAYOUT, bounds: saved });
  }
  const placed = saved && Number.isFinite(saved.x) && Number.isFinite(saved.y) && onScreen(saved);
  const area = screen.getPrimaryDisplay().workAreaSize;
  win = new BrowserWindow({
    width: saved?.width ?? Math.min(1100, area.width - 40),
    height: saved?.height ?? Math.min(780, area.height - 40),
    ...(placed ? { x: saved.x, y: saved.y } : {}),
    minWidth: 380,
    minHeight: 560,
    show: false,
    title: TITLE,
    icon: ICON,
    backgroundColor: "#0a0a0a",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: false,
      // Улаан дохионы дуу хэрэглэгч дарахгүйгээр дуугарна
      autoplayPolicy: "no-user-gesture-required",
      additionalArguments: [`--zkh-version=${app.getVersion()}`],
    },
  });
  win.setMenuBarVisibility(false);
  if (show) {
    // Хуудас зурагдмагц (удаан сүлжээнд хамгийн оройтвол 1.5 с-д) цонх гарна
    let revealed = false;
    const reveal = () => {
      if (revealed || !win) return;
      revealed = true;
      win.show();
    };
    win.once("ready-to-show", reveal);
    setTimeout(reveal, 1500);
  }

  const wc = win.webContents;
  // Шинэ цонх (target=_blank г.м) — аппын хэсэг бол энэ цонхонд, бусад нь (сайтын хуудас ч) системийн хөтчид
  wc.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(`${ORIGIN}/app`)) wc.loadURL(url);
    else openOutside(url);
    return { action: "deny" };
  });
  wc.on("will-navigate", (e, url) => {
    if (inside(url) || url.startsWith("file:")) return;
    e.preventDefault();
    openOutside(url);
  });
  // Сервертэй холбогдож чадаагүй — офлайн хуудас (өөрөө дахин оролдоно)
  wc.on("did-fail-load", (_e, code, _desc, url, isMain) => {
    if (!isMain || code === -3 /* ABORTED */) return;
    wc.loadFile(path.join(__dirname, "offline.html"), { query: { url: url || HOME } });
  });
  wc.on("context-menu", (_e, params) => editMenu(params)?.popup({ window: win }));
  wc.on("before-input-event", (e, input) => {
    if (input.type !== "keyDown") return;
    const ctrl = input.control || input.meta;
    const key = input.key.toLowerCase();
    if (key === "f5" || (ctrl && key === "r")) wc.reload();
    else if (ctrl && (key === "=" || key === "+")) wc.setZoomLevel(Math.min(wc.getZoomLevel() + 0.5, 4));
    else if (ctrl && key === "-") wc.setZoomLevel(Math.max(wc.getZoomLevel() - 0.5, -3));
    else if (ctrl && key === "0") wc.setZoomLevel(0);
    // Мэдэгдлээс сайтын хуудас (хүний нөөцийн «Утасны бүртгэл» г.м) нээгдсэн бол буцах
    else if (input.alt && key === "arrowleft" && wc.navigationHistory.canGoBack()) wc.navigationHistory.goBack();
    else if (input.alt && key === "arrowright" && wc.navigationHistory.canGoForward()) wc.navigationHistory.goForward();
    else if (input.control && input.shift && key === "i" && !app.isPackaged) wc.toggleDevTools();
    else return;
    e.preventDefault();
  });
  wc.on("page-title-updated", (e) => e.preventDefault());
  // Хулганы «буцах», «урагшлах» товч (Windows)
  win.on("app-command", (_e, command) => {
    if (command === "browser-backward" && wc.navigationHistory.canGoBack()) wc.navigationHistory.goBack();
    else if (command === "browser-forward" && wc.navigationHistory.canGoForward()) wc.navigationHistory.goForward();
  });
  wc.on("did-finish-load", kick);

  const remember = () => {
    if (!win || win.isMinimized() || win.isMaximized()) return;
    writeSettings({ bounds: win.getBounds() });
  };
  win.on("resized", remember);
  win.on("moved", remember);
  // Хаахад апп ажилласаар (tray) — мэдэгдэл ирсээр байна. Бүрэн гарах: tray-н «Гарах».
  win.on("close", (e) => {
    if (quitting) return;
    e.preventDefault();
    win.hide();
  });
  // Electron цонх далдлах, багасгахад хуудсанд «далд» гэж мэдэгддэггүй — өөрсдөө мэдэгдэнэ. Тэгвэл сайтын код
  // (lib, components/app) утсан дээрх шигээ ажиллана: апп түгжинэ, «Идэвхтэй» унтарна, чат нээлттэй гэж үзэхгүй
  // (шинэ зурвас мэдэгдлээр ирнэ), асуулгууд зогсоно.
  win.on("hide", () => pageVisibility(false));
  win.on("minimize", () => pageVisibility(false));
  win.on("show", () => pageVisibility(true));
  win.on("restore", () => pageVisibility(true));
  win.on("focus", () => {
    win.flashFrame(false);
    kick();
  });
  win.on("closed", () => {
    win = null;
  });
  wc.loadURL(HOME);
}

function pageVisibility(visible) {
  const js = visible
    ? `delete document.visibilityState; delete document.hidden; document.dispatchEvent(new Event("visibilitychange"));`
    : `Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
       Object.defineProperty(document, "hidden", { value: true, configurable: true });
       document.dispatchEvent(new Event("visibilitychange"));`;
  win?.webContents.executeJavaScript(js).catch(() => {});
}

function showWindow(url) {
  if (!win) createWindow({ show: true });
  else {
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  }
  if (!url) return;
  const wc = win.webContents;
  const current = (() => {
    try {
      return new URL(wc.getURL());
    } catch {
      return null;
    }
  })();
  // Апп нээлттэй бол хуудсыг дахин ачаалахгүй — тухайн хэсгийг (чат г.м) хуудас өөрөө нээнэ
  if (current?.origin === originUrl.origin && current.pathname === "/app" && url.startsWith("/app") && !wc.isLoading()) {
    wc.send("page-message", { type: "open", url });
  } else wc.loadURL(`${ORIGIN}${url.startsWith("/") ? url : "/app"}`);
}

function editMenu(params) {
  const flags = params.editFlags;
  const items = [];
  if (params.isEditable) {
    items.push(
      { label: "Таслах", role: "cut", enabled: flags.canCut },
      { label: "Хуулах", role: "copy", enabled: flags.canCopy },
      { label: "Буулгах", role: "paste", enabled: flags.canPaste },
      { type: "separator" },
      { label: "Бүгдийг сонгох", role: "selectAll" }
    );
  } else if (params.selectionText.trim()) {
    items.push({ label: "Хуулах", role: "copy" });
  }
  if (params.linkURL && /^https?:/.test(params.linkURL)) {
    items.push({ label: "Холбоосыг хуулах", click: () => require("electron").clipboard.writeText(params.linkURL) });
  }
  return items.length ? Menu.buildFromTemplate(items) : null;
}

// --- Tray, компьютер асахад нээгдэх ---

function autostartFile() {
  return path.join(os.homedir(), ".config", "autostart", "unit013.desktop");
}

function autostartOn() {
  if (process.platform === "linux") return fs.existsSync(autostartFile());
  return app.getLoginItemSettings({ args: ["--hidden"] }).openAtLogin;
}

function setAutostart(on) {
  writeSettings({ autostart: on });
  if (process.platform === "linux") {
    const file = autostartFile();
    if (!on) return fs.rmSync(file, { force: true });
    // .deb суулгасан бол /opt/Unit013/unit013 — process.execPath
    const exec = process.env.APPIMAGE || process.execPath;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(
      file,
      ["[Desktop Entry]", "Type=Application", `Name=${TITLE}`, `Exec="${exec}" --hidden`, `Icon=unit013`, "X-GNOME-Autostart-enabled=true", ""].join("\n")
    );
    return;
  }
  app.setLoginItemSettings({ openAtLogin: on, args: ["--hidden"] });
}

function trayMenu() {
  return Menu.buildFromTemplate([
    { label: "Нээх", click: () => showWindow() },
    { type: "separator" },
    {
      label: "Компьютер асахад нээгдэх",
      type: "checkbox",
      checked: autostartOn(),
      click: (item) => {
        setAutostart(item.checked);
        tray?.setContextMenu(trayMenu());
      },
    },
    { label: `Хувилбар ${app.getVersion()}`, enabled: false },
    { type: "separator" },
    {
      label: "Гарах",
      click: () => {
        quitting = true;
        app.quit();
      },
    },
  ]);
}

function createTray() {
  const image =
    process.platform === "win32"
      ? nativeImage.createFromPath(TRAY_ICON)
      : nativeImage.createFromPath(ICON).resize({ width: 24, quality: "best" });
  tray = new Tray(image);
  tray.setToolTip(TITLE);
  tray.setContextMenu(trayMenu());
  tray.on("click", () => showWindow());
}

function setUnread(count) {
  unread = Math.max(0, Number(count) || 0);
  tray?.setToolTip(unread ? `${TITLE} — ${unread} уншаагүй` : TITLE);
  if (process.platform === "linux") app.setBadgeCount(unread);
}

// --- Мэдэгдэл: серверийн /api/app/events (Server-Sent Events) ---

function notify(data) {
  const chat = data.kind === "chat";
  if (chat && typeof data.badge === "number") setUnread(data.badge);
  if (!Notification.isSupported()) return;
  const tag = typeof data.tag === "string" ? data.tag : null;
  const previous = tag ? byTag.get(tag) : null;
  // silent — харагдаж буй мэдэгдлийг дуугүй шинэчлэх (илгээгч зурвасаа устгасан г.м); байхгүй бол шинээр гаргахгүй
  const silent = data.silent === true;
  if (silent && !previous) return;
  previous?.close();
  const red = data.level === "red";
  const quiet = chat || data.kind === "news" || data.kind === "request";
  const n = new Notification({
    title: data.title || TITLE,
    body: data.body || "",
    icon: ICON,
    // Зарлан мэдээлэл (улаан, шар) — дарах хүртэл үлдэнэ; чат, мэдээ г.м энгийн
    urgency: quiet || data.level === "green" ? "normal" : "critical",
    timeoutType: !quiet && data.level !== "green" ? "never" : "default",
    silent,
  });
  shown.add(n);
  if (tag) byTag.set(tag, n);
  const forget = () => {
    shown.delete(n);
    if (tag && byTag.get(tag) === n) byTag.delete(tag);
  };
  n.on("click", () => {
    forget();
    showWindow(typeof data.url === "string" ? data.url : "/app");
  });
  n.on("close", forget);
  n.show();
  if (silent) return;
  if (red) {
    // Улаан дохио — аппыг нээж дуугаргана (утасны аппын адил)
    showWindow(typeof data.url === "string" ? data.url : "/app");
    win?.webContents.send("page-message", { type: "alarm" });
    win?.flashFrame(true);
  } else if (!win?.isFocused()) win?.flashFrame(true);
}

// Чатын зурвас шифрлэгдсэн (сайтын lib/chat-crypto.ts): мэдэгдэлд энэ компьютерт боосон түлхүүр + шифрлэгдсэн товч
// (secret) ирнэ. Нууц түлхүүр зөвхөн хуудасны IndexedDB-д тул хуудсаар (window.zkhOpenSecret) тайлуулна; цонх далд
// (tray-д) байхад ч хуудас ажиллаж байдаг. Тайлж чадахгүй бол серверийн текст («Шинэ зурвас»).
async function openSecret(secret) {
  if (!win || win.isDestroyed()) return null;
  const js = `window.zkhOpenSecret ? window.zkhOpenSecret(${JSON.stringify(secret)}) : null`;
  try {
    const text = await Promise.race([
      win.webContents.executeJavaScript(js, true),
      new Promise((resolve) => setTimeout(() => resolve(null), 3000)),
    ]);
    return typeof text === "string" && text ? (text.length > 140 ? `${text.slice(0, 140)}…` : text) : null;
  } catch {
    return null;
  }
}

function onPush(data) {
  if (!data?.secret || typeof data.secret !== "object") return notify(data);
  openSecret(data.secret).then((text) => notify(text ? { ...data, body: text } : data));
}

// Сервер 25 с тутам «амьд» тэмдэг илгээдэг — ийм удаан юу ч ирэхгүй бол (компьютер унтаад сэрсэн, сүлжээ солигдсон)
// холболт үхсэн гэж үзээд дахин холбогдоно
const IDLE_MS = 70_000;
// Холбогдоогүй хүлээж байхад (нэвтрээгүй, зөвшөөрөгдөөгүй, сүлжээгүй) хуудас ачаалагдах, цонх нээгдэх, компьютер
// сэрэхэд шууд дахин оролдоно — хүний нөөц зөвшөөрмөгц мэдэгдэл удалгүй эхэлнэ
let wake = () => {};
const kick = () => wake();

function nap(ms) {
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      wake = () => {};
      resolve();
    };
    const timer = setTimeout(done, ms);
    wake = done;
  });
}

async function listen() {
  let delay = 5_000;
  while (!quitting) {
    const ctrl = new AbortController();
    let idle;
    const alive = () => {
      clearTimeout(idle);
      idle = setTimeout(() => ctrl.abort(), IDLE_MS);
    };
    try {
      alive();
      const res = await session.defaultSession.fetch(`${ORIGIN}/api/app/events`, {
        headers: { Accept: "text/event-stream" },
        cache: "no-store",
        credentials: "include",
        signal: ctrl.signal,
      });
      debug("events", res.status);
      if (res.status === 401 || res.status === 403) {
        // Хараахан нэвтрээгүй, хүний нөөц зөвшөөрөөгүй — хэсэг хүлээгээд (эсвэл хуудас шинэчлэгдэхэд) дахин
        clearTimeout(idle);
        ctrl.abort();
        await nap(30_000);
        continue;
      }
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
      delay = 5_000;
      const revoked = await readEvents(res.body, alive);
      if (revoked) {
        // Хүний нөөц энэ компьютерийг хүчингүй болгосон — аппыг шинэчилнэ (чатын түүх арилна)
        ctrl.abort();
        win?.webContents.reload();
        continue;
      }
    } catch (err) {
      // сүлжээ тасарсан, сервер дахин асаж байна, холболт үхсэн
      debug("events error", err?.message ?? err);
    } finally {
      clearTimeout(idle);
    }
    if (quitting) return;
    await nap(delay);
    delay = Math.min(delay * 2, 60_000);
  }
}

/** Server-Sent Events-ийг уншина; хүчингүй болсон бол true */
async function readEvents(body, alive) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return false;
    alive();
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
    let end;
    while ((end = buffer.indexOf("\n\n")) >= 0) {
      const block = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      let event = "message";
      const data = [];
      for (const line of block.split("\n")) {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        else if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
      }
      debug("event", event);
      if (event === "push") {
        try {
          onPush(JSON.parse(data.join("\n")));
        } catch {}
      } else if (event === "revoked") return true;
    }
  }
}

// --- Шинэ хувилбар ---

const newer = (a, b) => {
  const pa = String(a).split(".").map(Number);
  const pb = String(b).split(".").map(Number);
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  return false;
};

async function checkUpdate() {
  try {
    const res = await net.fetch(`${ORIGIN}/api/desktop`, { cache: "no-store" });
    if (!res.ok) return;
    const info = await res.json();
    if (!info?.released || !newer(info.version, app.getVersion()) || readSettings().notifiedVersion === info.version) return;
    writeSettings({ notifiedVersion: info.version });
    if (!Notification.isSupported()) return;
    const n = new Notification({
      title: "Аппын шинэ хувилбар гарлаа",
      body: `${TITLE} ${info.version} — дарж татаж аваад суулгана уу.`,
      icon: ICON,
    });
    shown.add(n);
    n.on("click", () => {
      shown.delete(n);
      openOutside(`${ORIGIN}${info.page || "/download"}`);
    });
    n.show();
  } catch {}
}

// --- Хөтчөөр нэвтрэх ---
// Апп 127.0.0.1 дээр түр хүлээж авагч нээгээд үндсэн хөтөчид /desktop-login?port=&state=-ийг нээнэ. Тэнд нэвтэрсэн
// (Google, и-мэйл) хүн «Апп-д нэвтрэх» дарахад сайт нэг удаагийн тасалбарыг (Clerk sign-in token, 2 минут) хөтчөөр
// дамжуулан зөвхөн энэ компьютерийн 127.0.0.1 руу буцаана — өөр компьютерт очихгүй. state нь энэ хүлээлтийнх
// мөн эсэхийг шалгана. Апп тасалбараар /sign-in?__clerk_ticket=-ээр нэвтэрнэ.

const BROWSER_SIGN_IN_MS = 10 * 60_000;
let browserSignIn = null;

function stopBrowserSignIn() {
  if (!browserSignIn) return;
  clearTimeout(browserSignIn.timer);
  browserSignIn.server.close();
  browserSignIn.server.closeAllConnections();
  browserSignIn = null;
}

function signInPage(title, text) {
  return `<!doctype html><html lang="mn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>${title}</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0a0f0a;color:#e5e7eb;
font-family:system-ui,sans-serif}main{max-width:26rem;padding:2rem;text-align:center}h1{font-size:1.25rem}p{color:#9ca3af}</style>
</head><body><main><h1>${title}</h1><p>${text}</p></main></body></html>`;
}

async function startBrowserSignIn() {
  stopBrowserSignIn();
  const state = crypto.randomBytes(32).toString("base64url");
  const server = http.createServer((req, res) => {
    const url = new URL(req.url || "/", "http://127.0.0.1");
    if (req.method !== "GET" || url.pathname !== "/signed-in") {
      res.writeHead(404).end();
      return;
    }
    const got = Buffer.from(url.searchParams.get("state") || "");
    const ticket = url.searchParams.get("ticket") || "";
    const ok =
      got.length === state.length && crypto.timingSafeEqual(got, Buffer.from(state)) && /^[\w.-]{20,4096}$/.test(ticket);
    res.writeHead(ok ? 200 : 400, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    });
    res.end(
      ok
        ? signInPage("Нэвтэрлээ", "«013 анги» апп руугаа буцна уу — энэ хуудсыг хааж болно.")
        : signInPage("Амжилтгүй", "Холбоос хуучирсан байна. Апп дээрх «Хөтчөөр нэвтрэх» товчийг дахин дарна уу.")
    );
    if (!ok) return;
    stopBrowserSignIn();
    debug("browser sign-in: ticket received");
    showWindow(`/sign-in?__clerk_ticket=${encodeURIComponent(ticket)}&redirect_url=${encodeURIComponent("/app?tab=chat")}`);
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  browserSignIn = { server, timer: setTimeout(stopBrowserSignIn, BROWSER_SIGN_IN_MS) };
  const { port } = server.address();
  debug("browser sign-in: waiting on port", port);
  await shell.openExternal(`${ORIGIN}/desktop-login?port=${port}&state=${state}`);
  return true;
}

// --- Эхлэл ---

function start() {
  if (process.platform === "win32") app.setAppUserModelId("mn.unit013.desktop");
  Menu.setApplicationMenu(null);
  const ses = session.defaultSession;
  ses.setUserAgent(`${ses.getUserAgent()} ${MARK}`);
  // Сайтад зөвхөн мэдэгдэл, клипборд, бүтэн дэлгэц (видео) — камер, байршил г.м-г зөвшөөрөхгүй
  const allowed = new Set(["notifications", "clipboard-sanitized-write", "fullscreen"]);
  ses.setPermissionRequestHandler((_wc, permission, callback, details) => {
    callback(allowed.has(permission) && inside(details.requestingUrl || ""));
  });
  ses.setPermissionCheckHandler((_wc, permission, origin) => allowed.has(permission) && inside(origin || ""));
  // Зөвхөн өөрийн сайтын хуудаснаас (нэвтрэх хуудас, апп)
  ipcMain.handle("browser-sign-in", (event) => {
    let from = "";
    try {
      from = new URL(event.senderFrame?.url || "").origin;
    } catch {}
    if (from !== originUrl.origin) return false;
    return startBrowserSignIn().catch((err) => {
      debug("browser sign-in failed:", err?.message);
      stopBrowserSignIn();
      return false;
    });
  });

  // Анх суулгахад компьютер асахад нээгдэхээр тохируулна (tray-с унтрааж болно)
  if (readSettings().autostart === undefined && app.isPackaged && !process.env.ZKH_DESKTOP_DATA) setAutostart(true);

  createTray();
  // Компьютер асахад (--hidden) цонхыг нээхгүй — мэдэгдэл tray-с ирнэ, цонх дарахад л ачаалагдана
  if (!HIDDEN) createWindow({ show: true });
  listen();
  // Компьютер унтаад сэрэхэд холболтыг шууд сэргээнэ
  powerMonitor.on("resume", kick);
  checkUpdate();
  setInterval(checkUpdate, UPDATE_CHECK_MS);
}

app.on("before-quit", () => {
  quitting = true;
});
// Цонх хаагдсан ч tray-д ажилласаар
app.on("window-all-closed", () => {});
