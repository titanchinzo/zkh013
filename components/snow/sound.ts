import { ALARM_EVENT } from "@/lib/sound";

// «Цасны тулаан»-ы дуу: файлгүй, Web Audio-оор шууд үүсгэнэ. Хөтөч хүн дэлгэц дарсны дараа л дуу гаргуулдаг тул unlock()-ийг
// товшилтын дотор дуудна. iPhone-ий дуугүй товчлуурт захирагдана (audio session-д хүрэхгүй). Зарлан мэдээллийн дохио
// (components/app/alarm.tsx) дуугарвал шууд дуугүй болж, дохиог дарахгүй.

const PREF = "zkh-snow-sound";
const VOLUME = 0.5;

export class SnowSound {
  on: boolean;
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private alarmed = false;

  constructor() {
    let pref: string | null = null;
    try {
      pref = localStorage.getItem(PREF);
    } catch {}
    this.on = pref !== "off";
    window.addEventListener(ALARM_EVENT, this.onAlarm);
  }

  private onAlarm = () => {
    this.alarmed = true;
    void this.ctx?.suspend().catch(() => {});
  };

  destroy() {
    window.removeEventListener(ALARM_EVENT, this.onAlarm);
    void this.ctx?.close().catch(() => {});
    this.ctx = null;
  }

  toggle() {
    this.on = !this.on;
    this.alarmed = false;
    try {
      localStorage.setItem(PREF, this.on ? "on" : "off");
    } catch {}
    this.unlock();
    return this.on;
  }

  /** Товшилтын дотор дуудна */
  unlock() {
    if (!this.on || this.alarmed) return;
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
      } catch {
        return;
      }
      this.out = this.ctx.createGain();
      this.out.gain.value = VOLUME;
      this.out.connect(this.ctx.destination);
      this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state !== "running") void this.ctx.resume().catch(() => {});
  }

  private ready() {
    const { ctx, out } = this;
    return this.on && !this.alarmed && ctx?.state === "running" && out ? { ctx, out, t: ctx.currentTime } : null;
  }

  private envelope(ctx: AudioContext, out: AudioNode, t: number, peak: number, attack: number, length: number) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    gain.connect(out);
    return gain;
  }

  private hiss(kind: BiquadFilterType, from: number, to: number, length: number, peak: number, delay = 0) {
    const a = this.ready();
    if (!a) return;
    const t = a.t + delay;
    const source = a.ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = a.ctx.createBiquadFilter();
    filter.type = kind;
    filter.Q.value = kind === "bandpass" ? 1.4 : 0.6;
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + length);
    source.connect(filter).connect(this.envelope(a.ctx, a.out, t, peak, 0.008, length));
    source.start(t, Math.random() * 0.5, length + 0.05);
  }

  private tone(type: OscillatorType, from: number, to: number, length: number, peak: number, delay = 0) {
    const a = this.ready();
    if (!a) return;
    const t = a.t + delay;
    const source = a.ctx.createOscillator();
    source.type = type;
    source.frequency.setValueAtTime(from, t);
    source.frequency.exponentialRampToValueAtTime(to, t + length);
    source.connect(this.envelope(a.ctx, a.out, t, peak, 0.01, length));
    source.start(t);
    source.stop(t + length + 0.05);
  }

  /** Хонхны дуу */
  private bell(note: number, delay: number, peak = 0.28) {
    this.tone("sine", note, note, 0.9, peak, delay);
    this.tone("sine", note * 2.76, note * 2.74, 0.35, peak * 0.35, delay);
  }

  throw() {
    this.hiss("bandpass", 700, 2600, 0.16, 0.5);
  }
  land() {
    this.hiss("lowpass", 900, 260, 0.13, 0.3);
  }
  /** Оногдсон: «пад» гээд хүүхэд «өө» гэнэ; унасан бол уруудсан исгэрээ */
  hit(out: boolean) {
    this.hiss("lowpass", 2600, 380, 0.2, 0.9);
    this.tone("sine", 190, 70, 0.14, 0.7);
    this.tone("triangle", 430 + Math.random() * 120, 250, 0.2, 0.34, 0.07);
    if (out) this.tone("sine", 980, 210, 0.55, 0.2, 0.2);
  }
  count() {
    this.tone("sine", 620, 620, 0.14, 0.3);
  }
  start() {
    this.tone("sine", 930, 930, 0.32, 0.3);
    this.tone("sine", 1240, 1240, 0.32, 0.18);
  }
  /** Өрсөлдөгч, найз орж ирсэн */
  joined() {
    this.bell(784, 0);
    this.bell(1175, 0.13);
  }
  won() {
    [523, 659, 784, 1047, 784, 1047].forEach((note, i) => this.bell(note, i * 0.13 + (i > 3 ? 0.08 : 0), 0.3));
  }
  lost() {
    [392, 370, 349, 262].forEach((note, i) => this.tone("triangle", note, note * (i === 3 ? 0.94 : 1), i === 3 ? 0.7 : 0.24, 0.22, i * 0.2));
  }
}
