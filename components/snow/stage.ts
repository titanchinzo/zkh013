import { HIT_X, HIT_Y, MAX_REACH, MIN_REACH, reachOf, type Side } from "@/lib/snow/sim";
import type { KidView, Match, MatchEvent } from "@/lib/snow/match";
import { clamp } from "@/components/festive/scene/pen";
import { drawTreeLights } from "@/components/festive/scene/props";
import { cameraFor, drawField, project, unproject, type Camera, type Scene } from "@/components/snow/field";
import { drawBall, drawHearts, drawKid, drawStars, type Pose } from "@/components/snow/kids";

// «Цасны тулаан»-ы тайз: тоглолтыг (lib/snow/match.ts) кадр бүрд зурж, хуруу, хулганы хөдөлгөөнийг дамжуулна. Хоёр давхар:
// доор нь хөдлөхгүй дэвсгэр (мөр, цасны толбо үлдэнэ), дээр нь хөдөлгөөнтэй бүхэн.

/** Хүүхдийн өндөр; хуруу үүнээс ойр буувал барина (талбайн нэгжээр) */
const KID = 15;
const GRAB = 14;
/** Мөр үлдээх завсар */
const STEP = 4.5;
const MAX_PIXELS = 3_200_000;

const approach = (from: number, to: number, step: number) => (from < to ? Math.min(to, from + step) : Math.max(to, from - step));

type Actor = { x: number; y: number; stride: number; pace: number; walked: number; foot: number; thrown: number; hit: number; sit: number; angel: number; blink: number };
type Puff = { x: number; y: number; vx: number; vy: number; r: number; age: number; life: number };
type Flake = { x: number; y: number; r: number; speed: number; sway: number };
type Touch = { kid: number; dx: number; dy: number };

export class Stage {
  /** Кадр бүрд, зурахаас өмнө */
  onFrame: ((events: MatchEvent[], now: number) => void) | null = null;
  /** Баярлах баг (тоглолт дууссан) */
  cheer: Side | null = null;
  /** Багийнхан хэнийх болохыг ялгах тэмдэг (олуулаа тоглоход), үгүй бол null */
  label: ((owner: string) => string) | null = null;
  private match: Match | null = null;
  private back = document.createElement("canvas");
  private front = document.createElement("canvas");
  /** Мөргүй цэвэр дэвсгэр — мөр аажмаар цасанд дарагдана */
  private clean = document.createElement("canvas");
  private probe = document.createElement("div");
  private cam: Camera | null = null;
  private scene: Scene | null = null;
  private dpr = 1;
  private actors: Actor[] = [];
  private puffs: Puff[] = [];
  private flakes: Flake[] = Array.from({ length: 44 }, () => ({ x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 1.7, speed: 0.025 + Math.random() * 0.05, sway: Math.random() * 7 }));
  private touches = new Map<number, Touch>();
  private raf = 0;
  private last = 0;
  private shakeUntil = 0;
  private fadeAt = 0;
  private calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  private observer: ResizeObserver;

  constructor(private host: HTMLElement) {
    for (const canvas of [this.back, this.front]) {
      canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;touch-action:none;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none";
      host.append(canvas);
    }
    this.front.dataset.snow = "stage";
    // Туршилтад (next dev): хүүхдүүд дэлгэцийн хаана байгааг мэдэх
    if (process.env.NODE_ENV !== "production") Object.assign(this.front, { snow: () => this.inspect() });
    this.probe.style.cssText = "position:absolute;visibility:hidden;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)";
    host.append(this.probe);
    const { front } = this;
    front.addEventListener("pointerdown", this.onDown);
    front.addEventListener("pointermove", this.onMove);
    front.addEventListener("pointerup", this.onUp);
    front.addEventListener("pointercancel", this.onUp);
    front.addEventListener("contextmenu", this.prevent);
    // iPhone: удаан дарахад томруулагч, хуудас гүйлгэх хөдөлгөөн гарахгүй
    front.addEventListener("touchstart", this.prevent, { passive: false });
    this.observer = new ResizeObserver(() => this.layout());
    this.observer.observe(host);
    this.layout();
    this.raf = requestAnimationFrame(this.frame);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.observer.disconnect();
    this.back.remove();
    this.front.remove();
    this.probe.remove();
  }

  show(match: Match | null) {
    const sameSide = this.match?.me === match?.me;
    this.match = match;
    this.cheer = null;
    this.puffs = [];
    this.actors = (match?.kids ?? []).map(({ x, y }, i) => ({ x, y, stride: 0, pace: 0, walked: 0, foot: 1, thrown: -9999, hit: -9999, sit: 0, angel: 0, blink: i * 900 }));
    this.touches.clear();
    if (sameSide) this.wipe(1);
    else this.layout();
  }

  private inspect() {
    const { cam, match } = this;
    if (!cam || !match) return null;
    const kids = match.kids.map((k) => ({ ...k, at: project(cam, k.x, k.y, KID * 0.42) }));
    return { me: match.me, live: match.live, left: match.left, balls: match.balls, kids, unit: cam.s, deep: cam.s * cam.ky, land: cam.land };
  }

  // ---------- Хэмжээ, дэвсгэр ----------

  private layout() {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (w * h)));
    this.dpr = dpr;
    for (const canvas of [this.back, this.front, this.clean]) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const inset = getComputedStyle(this.probe);
    this.cam = cameraFor(w, h, this.match?.me === 1, { top: parseFloat(inset.paddingTop) || 0, bottom: parseFloat(inset.paddingBottom) || 0 });
    const c = this.clean.getContext("2d")!;
    c.scale(dpr, dpr);
    this.scene = drawField(c, this.cam);
    this.wipe(1);
  }

  /** Мөрийг цасаар дарна */
  private wipe(amount: number) {
    const c = this.back.getContext("2d")!;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = amount;
    c.drawImage(this.clean, 0, 0);
    c.globalAlpha = 1;
  }

  /** Дэвсгэр дээр үлдэх толбо: гутлын мөр, цасны хонхор */
  private stamp(x: number, y: number, rx: number, ry: number, color: string) {
    const { cam } = this;
    if (!cam) return;
    const p = project(cam, x, y);
    const c = this.back.getContext("2d")!;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(p.x, p.y, rx * cam.s, ry * cam.s, 0, 0, Math.PI * 2);
    c.fill();
  }

  // ---------- Хуруу, хулгана ----------

  private prevent = (e: Event) => e.preventDefault();

  private point(e: PointerEvent) {
    const box = this.front.getBoundingClientRect();
    return { px: e.clientX - box.left, py: e.clientY - box.top };
  }

  private nearest({ px, py }: { px: number; py: number }) {
    const { cam, match } = this;
    let best = -1;
    let least = Infinity;
    if (!cam || !match) return best;
    match.kids.forEach((k, i) => {
      if (!k.mine || k.hp <= 0) return;
      const p = project(cam, k.x, k.y, KID * 0.42);
      const d = Math.hypot(px - p.x, py - p.y);
      if (d < GRAB * cam.s && d < least) [best, least] = [i, d];
    });
    return best;
  }

  private onDown = (e: PointerEvent) => {
    const { cam, match } = this;
    if (e.button || !cam || !match) return;
    const at = this.point(e);
    const kid = this.nearest(at);
    if (kid < 0 || [...this.touches.values()].some((t) => t.kid === kid)) return;
    try {
      this.front.setPointerCapture(e.pointerId);
    } catch {}
    const to = unproject(cam, at.px, at.py);
    const k = match.kids[kid];
    this.touches.set(e.pointerId, { kid, dx: k.x - to.x, dy: k.y - to.y });
    match.grab(kid, performance.now());
    this.front.style.cursor = "grabbing";
  };

  private onMove = (e: PointerEvent) => {
    const { cam, match } = this;
    if (!cam || !match) return;
    const touch = this.touches.get(e.pointerId);
    if (!touch) {
      if (e.pointerType === "mouse") this.front.style.cursor = this.nearest(this.point(e)) >= 0 ? "grab" : "";
      return;
    }
    const { px, py } = this.point(e);
    const to = unproject(cam, px, py);
    match.drag(touch.kid, to.x + touch.dx, to.y + touch.dy);
  };

  private onUp = (e: PointerEvent) => {
    const touch = this.touches.get(e.pointerId);
    if (!touch) return;
    this.touches.delete(e.pointerId);
    this.match?.release(touch.kid, performance.now());
    this.front.style.cursor = e.pointerType === "mouse" ? "grab" : "";
  };

  // ---------- Кадр ----------

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const dt = clamp(now - this.last, 0, 60);
    this.last = now;
    const { match } = this;
    let events: MatchEvent[] = [];
    if (match) {
      // Суугаад босоход хуруу дээр нь хэвээр байвал дахин цэнэглэж эхэлнэ
      for (const { kid } of this.touches.values()) match.grab(kid, now);
      events = match.update(now);
      for (const e of events) this.react(e, now);
    }
    this.onFrame?.(events, now);
    if (now - this.fadeAt > 1500) {
      this.fadeAt = now;
      this.wipe(0.1);
    }
    this.draw(now, dt);
  };

  private react(e: MatchEvent, now: number) {
    if (e.k === "throw") {
      this.actors[e.kid].thrown = now;
      return;
    }
    const { cam } = this;
    if (!cam) return;
    if (e.k === "puff") {
      this.burst(e.x, e.y, e.z + 0.6, 9, 1);
      if (!e.z) this.stamp(e.x, e.y, 2.3, 1.2, "rgba(104,132,196,.3)");
      return;
    }
    const a = this.actors[e.kid];
    a.hit = now;
    this.burst(a.x, a.y, KID * 0.62, e.out ? 26 : 18, 1.35);
    if (this.match?.kids[e.kid].mine && !this.calm) this.shakeUntil = now + 220;
  }

  private burst(x: number, y: number, z: number, n: number, power: number) {
    const { s } = this.cam!;
    const p = project(this.cam!, x, y, z);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.018 + Math.random() * 0.05) * s * power;
      this.puffs.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 0.03 * s * power, r: (0.35 + Math.random() * 0.75) * s * power, age: 0, life: 320 + Math.random() * 380 });
    }
    if (this.puffs.length > 260) this.puffs.splice(0, this.puffs.length - 260);
  }

  private draw(now: number, dt: number) {
    const { cam, scene, match } = this;
    const c = this.front.getContext("2d")!;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.front.width, this.front.height);
    if (!cam || !scene) return;
    const shake = now < this.shakeUntil ? ((this.shakeUntil - now) / 220) * 5 : 0;
    c.setTransform(this.dpr, 0, 0, this.dpr, Math.sin(now / 17) * shake * this.dpr, Math.cos(now / 23) * shake * this.dpr);

    drawTreeLights(c, scene.tree, now);
    for (const { x, y, size } of scene.smoke)
      for (let i = 0; i < 7; i++) {
        const t = (now / 6200 + i / 7) % 1;
        c.fillStyle = `rgba(236,238,255,${0.24 * (1 - t) * Math.min(1, t * 6)})`;
        c.beginPath();
        c.arc(x + Math.sin(t * 4) * size * 0.04 + t * size * 0.2, y - t * size * 0.5, size * (0.022 + t * 0.06), 0, Math.PI * 2);
        c.fill();
      }

    if (match) this.drawMatch(c, cam, match, now, dt);

    this.puffs = this.puffs.filter((p) => (p.age += dt) < p.life);
    for (const p of this.puffs) {
      const k = p.age / p.life;
      c.fillStyle = `rgba(255,255,255,${0.95 * (1 - k)})`;
      c.beginPath();
      c.arc(p.x + p.vx * p.age, p.y + p.vy * p.age + 0.00011 * cam.s * p.age * p.age, p.r * (1 - k * 0.55), 0, Math.PI * 2);
      c.fill();
    }

    if (!this.calm) {
      c.fillStyle = "rgba(255,255,255,.85)";
      c.beginPath();
      for (const f of this.flakes) {
        f.y += (f.speed * dt) / 1000;
        if (f.y > 1.02) Object.assign(f, { y: -0.02, x: Math.random() });
        const x = f.x * cam.w + Math.sin(now / 1300 + f.sway) * 12;
        c.moveTo(x + f.r, f.y * cam.h);
        c.arc(x, f.y * cam.h, f.r, 0, Math.PI * 2);
      }
      c.fill();
    }
  }

  private drawMatch(c: CanvasRenderingContext2D, cam: Camera, match: Match, now: number, dt: number) {
    const { s } = cam;
    match.kids.forEach((k, i) => this.animate(this.actors[i], k, now, dt));
    match.kids.forEach((k) => k.mine && k.held !== null && this.drawAim(c, cam, match, k, now));

    c.fillStyle = "rgba(52,76,138,.32)";
    for (const b of match.balls) {
      const p = project(cam, b.x, b.y);
      const r = clamp(1 - b.z / 60, 0.55, 1) * 2.2 * s;
      c.beginPath();
      c.ellipse(p.x, p.y, r, r * 0.45, 0, 0, Math.PI * 2);
      c.fill();
    }

    // Ойрынх нь урд
    const items = [
      ...match.kids.map((k, i) => ({ y: project(cam, k.x, k.y).y - (k.hp > 0 ? 0 : s * 3), draw: () => this.drawActor(c, cam, match, k, i, now) })),
      ...match.balls.map((b) => {
        const p = project(cam, b.x, b.y, b.z);
        return { y: project(cam, b.x, b.y).y + s, draw: () => drawBall(c, p.x, p.y, 1.75 * s * (1 + b.z * 0.012)) };
      }),
    ];
    items.sort((a, b) => a.y - b.y).forEach((item) => item.draw());

    match.kids.forEach((k) => {
      if (k.hp <= 0) return;
      const p = project(cam, k.x, k.y);
      const scale = (KID * s) / 100;
      c.save();
      c.translate(p.x, p.y - scale * (k.stun ? 100 : 114));
      const size = Math.max(scale, 0.62);
      c.scale(size, size);
      drawHearts(c, k.hp, k.max);
      const tag = this.label?.(k.owner);
      if (tag) {
        c.font = "20px sans-serif";
        c.textAlign = "center";
        c.fillText(tag, 0, -13);
      }
      c.restore();
    });
  }

  private animate(a: Actor, k: KidView, now: number, dt: number) {
    const moved = Math.hypot(k.x - a.x, k.y - a.y);
    const speed = dt ? (moved / dt) * 1000 : 0;
    a.pace = approach(a.pace, k.stun || k.hp <= 0 ? 0 : clamp(speed / 55, 0, 1), dt / 110);
    a.stride = a.pace > 0.02 ? a.stride + moved * 0.4 : 0;
    a.sit = approach(a.sit, k.stun && k.hp > 0 ? 1 : 0, dt / 110);
    a.angel = approach(a.angel, k.hp > 0 ? 0 : 1, dt / 320);
    if (now > a.blink + 130) a.blink = now + 1400 + Math.random() * 3200;
    a.walked += moved;
    if (a.walked > STEP && moved < STEP * 2 && k.hp > 0) {
      a.walked = 0;
      a.foot = -a.foot;
      const land = this.cam?.land;
      this.stamp(k.x + (land ? 0 : a.foot * 1.3), k.y + (land ? a.foot * 1.3 : 0), 0.8, 0.46, "rgba(98,126,192,.3)");
    }
    a.x = k.x;
    a.y = k.y;
  }

  private drawActor(c: CanvasRenderingContext2D, cam: Camera, match: Match, k: KidView, i: number, now: number) {
    const a = this.actors[i];
    const near = k.side === match.me;
    const p = project(cam, k.x, k.y);
    const scale = (KID * cam.s) / 100;
    const since = now - a.thrown;
    const held = this.cheer === null ? k.held : null;
    const power = held === null ? 0 : (reachOf(held) - MIN_REACH) / (MAX_REACH - MIN_REACH);
    const winner = this.cheer === k.side && k.hp > 0;
    const bump = now - a.hit < 240 ? Math.sin(((now - a.hit) / 240) * Math.PI) * 9 : 0;
    const out = k.hp <= 0;
    const pose: Pose = {
      back: near && !cam.land && !out && !winner,
      turn: out ? 0 : cam.land ? (near ? -0.85 : 0.85) : 0,
      stride: a.stride,
      pace: a.pace,
      arm: held !== null ? Math.min(1, held / 160) : since < 80 ? 1 - (since / 80) * 1.8 : since < 340 ? -0.8 * (1 - (since - 80) / 260) : 0,
      ball: held === null ? 0 : 5.5 + 4.5 * power,
      sit: a.sit,
      angel: a.angel,
      flap: now / 300 + i,
      jump: bump + (winner && !this.calm ? Math.abs(Math.sin(now / 170 + i * 0.9)) * 15 : 0),
      cheer: winner,
      blink: now > a.blink,
      splat: clamp(1 - (now - a.hit - 700) / 900, 0, 1),
    };
    c.save();
    c.translate(p.x, p.y);
    c.scale(scale, scale);
    if (out) {
      // Цасан дээрх «далавч»
      c.fillStyle = "rgba(96,126,194,.3)";
      c.beginPath();
      c.ellipse(-12, -8, 40, 25, 0, 0, Math.PI * 2);
      c.fill();
    } else {
      c.fillStyle = "rgba(52,76,138,.28)";
      c.beginPath();
      c.ellipse(0, -1, 23 - pose.jump * 0.3, 7.5 - pose.jump * 0.1, 0, 0, Math.PI * 2);
      c.fill();
      if (k.mine && match.kids.some((o) => o.side === k.side && !o.mine)) {
        c.strokeStyle = "#ffd84d";
        c.lineWidth = 3;
        c.stroke();
      }
    }
    // Дөнгөж боссон хүүхэд анивчина — энэ үед оногдохгүй
    if (k.safe && !k.stun && !out && Math.floor(now / 110) % 2) c.globalAlpha = 0.55;
    drawKid(c, k.side, i, pose);
    c.globalAlpha = 1;
    if (a.sit > 0.6 && !out) drawStars(c, now);
    c.restore();
  }

  /** Цэнэглэж байхад цас хаана унахыг харуулна: дарж байх тусам холдоно */
  private drawAim(c: CanvasRenderingContext2D, cam: Camera, match: Match, k: KidView, now: number) {
    const ahead = k.side ? -1 : 1;
    const reach = reachOf(k.held!);
    // Цас унахынхаа өмнө 12 орчим нэгж намуухан нисдэг — тэр хэсэгт байгаа хүүхэд бүгд оногдоно
    const zone = k.y + ahead * (reach - 6);
    const target = match.kids.some((o) => o.side !== k.side && o.hp > 0 && Math.abs(o.x - k.x) < HIT_X && Math.abs(o.y - zone) < 6 + HIT_Y);
    c.fillStyle = "rgba(66,94,164,.5)";
    for (let d = 9; d < reach - 18; d += 6) {
      const p = project(cam, k.x, k.y + ahead * d);
      c.beginPath();
      c.arc(p.x, p.y, Math.max(1.4, cam.s * 0.38), 0, Math.PI * 2);
      c.fill();
    }
    const p = project(cam, k.x, zone);
    const [across, deep] = [HIT_X, HIT_Y + 6];
    const [rx, ry] = cam.land ? [deep * cam.s, across * cam.s * cam.ky] : [across * cam.s, deep * cam.s * cam.ky];
    c.save();
    c.translate(p.x, p.y);
    c.beginPath();
    c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    c.fillStyle = target ? "rgba(255,205,64,.42)" : "rgba(255,255,255,.3)";
    c.fill();
    c.setLineDash([cam.s * 1.6, cam.s * 1.1]);
    c.lineDashOffset = -now / 40;
    c.lineWidth = Math.max(2, cam.s * 0.5);
    c.strokeStyle = target ? "#ff9f1c" : k.side ? "#2f7fe0" : "#e23b45";
    c.stroke();
    c.restore();
  }
}
