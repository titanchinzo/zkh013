import type { RoomView, RoundView, Seat, SnowAction } from "@/lib/snow/shared";
import type { Snapshot } from "@/lib/snow/sim";

// Хүнтэй тоглох холболт (хөтөч тал): сервер → хөтөч урсгал (EventSource), хөтөч → сервер POST. Нэг удаад ганц POST явна —
// үйлдлүүд дарааллаараа хүрнэ; явж байх хооронд хуримтлагдсан чирэлтээс хүүхэд бүрийн сүүлийнхийг л илгээнэ.

/** Тоглож байхад үүнээс удаан чимээгүй бол холболт тасарсан гэж үзнэ (утас сүлжээ солиход хөтөч мэдэхгүй байж болно) */
const SILENT_MS = 3000;
const MAX_QUEUE = 40;

export type Handlers = {
  room: (view: RoomView) => void;
  round: (view: RoundView) => void;
  snap: (snap: Snapshot) => void;
  /** Урсгал холбогдсон / тасарч, дахин холбогдохыг оролдож байна */
  link: (up: boolean) => void;
  /** Суудал алга болсон; moved — энэ суудлаар өөр цонхноос орсон */
  gone: (moved: boolean) => void;
};

export class Connection {
  /** Илгээсэн үйлдлийн хариу ирэх хугацаа (сүүлийн хэдийн дундаж, мс) */
  rtt = 80;
  /** Тоглолт явж байна — төлөв тасралтгүй ирэх ёстой */
  playing = false;
  /** Чирэлтийг ингэж завсарлаж (мс) илгээнэ — сервер хэлнэ (RoomView.gap); барих, шидэхийг шууд */
  gap = 80;
  private stream: EventSource | null = null;
  private url: string;
  private queue: SnowAction[] = [];
  private sending = false;
  private sentAt = 0;
  private heardAt = 0;
  private hiddenAt = 0;
  private timer = 0;
  private retry = 0;
  private watch: number;
  private closed = false;

  constructor(
    readonly seat: Seat,
    private on: Handlers
  ) {
    this.url = `/api/snow/${seat.code}`;
    this.watch = window.setInterval(() => {
      if (!this.playing || !this.stream || performance.now() - this.heardAt < SILENT_MS) return;
      this.on.link(false);
      this.open();
    }, 1000);
    document.addEventListener("visibilitychange", this.onVisibility);
    window.addEventListener("online", this.open);
    this.open();
  }

  private onVisibility = () => {
    if (document.visibilityState === "hidden") {
      this.hiddenAt = performance.now();
      // Утас далд орсон хөтчийг зогсоодог тул тасарснаа серверт шууд мэдэгдэнэ; компьютерт өөр таб руу шилжээд хүлээж болно
      if (!window.matchMedia("(pointer: fine)").matches) this.drop();
    } else if (!this.stream || performance.now() - this.hiddenAt > SILENT_MS) this.open();
  };

  private drop() {
    this.stream?.close();
    this.stream = null;
    window.clearTimeout(this.retry);
  }

  private open = () => {
    if (this.closed) return;
    this.drop();
    this.heardAt = performance.now();
    const { id, token } = this.seat;
    const stream = new EventSource(`${this.url}?p=${encodeURIComponent(id)}&k=${encodeURIComponent(token)}`);
    this.stream = stream;
    const listen = <T>(name: string, handle: (data: T) => void) =>
      stream.addEventListener(name, (e) => {
        if (this.stream !== stream) return;
        this.heardAt = performance.now();
        handle(JSON.parse((e as MessageEvent<string>).data) as T);
      });
    listen("room", this.on.room);
    listen("round", this.on.round);
    listen("snap", this.on.snap);
    listen<{ moved?: boolean }>("bye", ({ moved }) => this.lose(Boolean(moved)));
    stream.onopen = () => this.stream === stream && this.on.link(true);
    stream.onerror = () => {
      if (this.stream !== stream) return;
      this.on.link(false);
      // CONNECTING — хөтөч өөрөө дахин холбогдоно; CLOSED — сервер татгалзсан (суудал алга, түр унтарсан)
      if (stream.readyState === EventSource.CLOSED) void this.check();
    };
  };

  private async check() {
    const res = await this.post([]);
    if (this.closed) return;
    if (res && res.status < 500 && !res.ok) this.lose(false);
    else this.retry = window.setTimeout(this.open, 1500);
  }

  private lose(moved: boolean) {
    if (this.closed) return;
    this.close();
    this.on.gone(moved);
  }

  private post(a: SnowAction[]) {
    const { id: p, token: k } = this.seat;
    return fetch(this.url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ p, k, a }) }).catch(() => null);
  }

  send = (action: SnowAction) => {
    if (this.closed) return;
    const { queue } = this;
    const previous = queue.findLastIndex((q) => q[1] === action[1]);
    if (action[0] === "m" && previous >= 0 && queue[previous][0] === "m") queue[previous] = action;
    else queue.push(action);
    if (queue.length > MAX_QUEUE) queue.shift();
    this.schedule(action[0] === "m" ? this.pause() : 0);
  };

  private pause() {
    return Math.max(0, this.gap - (performance.now() - this.sentAt));
  }

  private schedule(wait: number) {
    if (this.sending) return;
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void this.flush(), wait);
  }

  private async flush() {
    if (this.sending || this.closed || !this.queue.length) return;
    const batch = this.queue;
    this.queue = [];
    this.sending = true;
    this.sentAt = performance.now();
    const res = await this.post(batch);
    this.sending = false;
    if (this.closed) return;
    if (!res) {
      // Сүлжээ тасарсан: алдсан үйлдлүүд дарааллынхаа эхэнд үлдэнэ
      this.queue = [...batch, ...this.queue].slice(-MAX_QUEUE);
      return this.schedule(400);
    }
    if (res.status === 404) return this.lose(false);
    this.rtt += (Math.min(1000, performance.now() - this.sentAt) - this.rtt) * 0.2;
    if (this.queue.length) this.schedule(this.queue.every(([kind]) => kind === "m") ? this.pause() : 0);
  }

  /** Тоглолтоос гарна — сервер хүлээлгүй мэднэ (холболтоо тасалсны дараа ч) */
  leave() {
    const { id: p, token: k } = this.seat;
    const body = JSON.stringify({ p, k, a: [["x"]] });
    if (!navigator.sendBeacon?.(this.url, body)) void fetch(this.url, { method: "POST", body, keepalive: true }).catch(() => {});
    this.close();
  }

  /** Холболтоо л таслана: суудал нь хэсэг хадгалагдана (апп түгжигдсэн г.м) */
  close() {
    this.closed = true;
    this.drop();
    window.clearTimeout(this.timer);
    window.clearInterval(this.watch);
    document.removeEventListener("visibilitychange", this.onVisibility);
    window.removeEventListener("online", this.open);
  }
}
