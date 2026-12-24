import "server-only";

// Сервер зогсоход (шинэ хувилбар, дахин асаалт) нээлттэй урсгалуудаа (Server-Sent Events) өөрсдөө хаана. Next.js зогсохын
// өмнө холболт бүр дуусахыг хүлээдэг: компьютерийн апп, тоглоомын урсгал дуусдаггүй тул systemd 90 секунд хүлээгээд хүчээр
// зогсоодог, тэр хооронд сайт, апп, зарлан мэдээлэл ажилладаггүй байсан. Явж байгаа хүсэлтүүд дуустлаа үргэлжилнэ.

/** Үүнээс удаан дуусаагүй хүсэлтийг хүлээхгүй */
const WAIT_MS = 10_000;

const store = globalThis as typeof globalThis & { __zkhStreams?: Set<() => void> };
const streams = (store.__zkhStreams ??= new Set());

/** Урсгал нээгдэхэд: сервер зогсоход close дуудагдана. Буцаах функц — урсгал хаагдсан үед */
export function onShutdown(close: () => void) {
  streams.add(close);
  return () => {
    streams.delete(close);
  };
}

/** Сервер асахад нэг удаа дуудна (instrumentation.ts) */
export function closeStreamsOnShutdown() {
  process.once("SIGTERM", () => {
    for (const close of [...streams]) close();
    setTimeout(() => process.exit(143), WAIT_MS).unref();
  });
}
