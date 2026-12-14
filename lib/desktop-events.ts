import "server-only";

// Компьютерийн апп (desktop/, Electron) руу мэдэгдэл: Electron-д хөтчийн Web Push (Google-ийн push үйлчилгээ) байхгүй
// тул апп серверт /api/app/events (Server-Sent Events) холболт нээлттэй барьж, утсанд очих мэдэгдлийн яг адилыг
// (lib/push.ts pushToDevices) эндээс авна. Апп түгжээтэй, цонх нь хаалттай (tray-д) үед ч ирнэ — Web Push шиг.
// Сервер ганц процесс тул холболтуудыг санах ойд хадгална (дахин асахад апп өөрөө дахин холбогдоно).

export type DesktopClient = { deviceId: string; userId: string; send: (event: string, data: unknown) => void; close: () => void };

const store = globalThis as typeof globalThis & { __zkhDesktopClients?: Set<DesktopClient> };
const clients = (store.__zkhDesktopClients ??= new Set());

export function addDesktopClient(client: DesktopClient) {
  clients.add(client);
  return () => clients.delete(client);
}

/** Хүчингүй болгосон төхөөрөмжүүдийн холболтыг тасална */
export function dropDesktopDevices(deviceIds: string[]) {
  const ids = new Set(deviceIds);
  for (const c of [...clients]) {
    if (!ids.has(c.deviceId)) continue;
    clients.delete(c);
    c.close();
  }
}

/** Эдгээр хүмүүсийн (өгөөгүй бол бүгдийн) холбогдсон компьютерт мэдэгдэл; dataFor — хүн (төхөөрөмж) бүрийн өгөгдөл */
export function emitToDesktops(dataFor: (userId: string, deviceId: string) => unknown, userIds?: string[], exclude?: string[]) {
  const only = userIds ? new Set(userIds) : null;
  const skip = new Set(exclude ?? []);
  let sent = 0;
  for (const c of clients) {
    if ((only && !only.has(c.userId)) || skip.has(c.userId)) continue;
    c.send("push", dataFor(c.userId, c.deviceId));
    sent++;
  }
  return sent;
}

/** Туршилт, оношилгоонд — одоо холбогдсон компьютерийн тоо */
export const desktopClientCount = () => clients.size;
