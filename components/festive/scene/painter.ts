import { HEIGHT, place, type Env, type Placed, type Scene } from "@/components/festive/scene/scene";

/** Үзэгдлийг canvas дээр зурна: хөдлөхгүй хэсгийг хэмжээ өөрчлөгдөхөд нэг удаа, үлдсэнийг кадр бүрд */
export class Painter {
  // Хөдлөхгүй гурван давхар: тэнгэр, газар, тоглолтын эд зүйлс — хооронд нь хөдлөх зүйлс орно
  private heaven = document.createElement("canvas");
  private ground = document.createElement("canvas");
  private props = document.createElement("canvas");
  private placed: Placed[] = [];
  /** Нэгжээр: өргөн; px — нэг нэгж хэдэн пиксел */
  private w = 0;
  private px = 1;

  constructor(private canvas: HTMLCanvasElement, private scene: Scene, private env: Env) {}

  /** width, height — CSS px, hole — голд нь хоосон үлдээх өргөн (CSS px) */
  resize(width: number, height: number, dpr: number, hole = 0) {
    const unit = height / HEIGHT;
    this.w = width / unit;
    this.px = unit * dpr;
    for (const canvas of [this.canvas, this.heaven, this.ground, this.props]) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    this.placed = place(this.scene.acts, this.w, Math.max(hole / unit, (this.env.card && this.scene.middle) || 0));
    this.base();
  }

  /** Далбааны зураг ачаалагдсаны дараа ч дуудна */
  base() {
    const { scene, env, w } = this;
    const clean = (canvas: HTMLCanvasElement) => {
      const c = canvas.getContext("2d")!;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, canvas.width, canvas.height);
      c.setTransform(this.px, 0, 0, this.px, 0, 0);
      return c;
    };
    if (env.card) scene.sky?.(clean(this.heaven), w, env);
    scene.ground(clean(this.ground), w, env);
    const c = clean(this.props);
    this.acts(c, (act, side) => act.still?.(c, env, side));
  }

  private acts(c: CanvasRenderingContext2D, draw: (act: Placed["act"], side: 1 | -1) => void) {
    for (const { act, x } of this.placed) {
      c.save();
      c.translate(x, 0);
      draw(act, x < this.w / 2 ? 1 : -1);
      c.restore();
    }
  }

  frame(t: number) {
    const { scene, env, w, px } = this;
    const c = this.canvas.getContext("2d")!;
    const layer = (image: HTMLCanvasElement) => {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(image, 0, 0);
      c.setTransform(px, 0, 0, px, 0, 0);
    };
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (env.card) layer(this.heaven);
    c.setTransform(px, 0, 0, px, 0, 0);
    scene.back?.(c, w, t, env);
    layer(this.ground);
    scene.mid?.(c, w, t, env);
    layer(this.props);
    this.acts(c, (act, side) => act.live?.(c, t, env, side));
    scene.front?.(c, w, t, env);
  }
}
