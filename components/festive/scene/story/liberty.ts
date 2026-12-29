import { drawDove, drawHorse, HORSES, STRIDE } from "@/components/festive/scene/animals";
import { carrier } from "@/components/festive/scene/army";
import { battery, blast, duel, foes, HIT, KNEEL, rifle, sabre, shooter, SIEGE, STEPPE } from "@/components/festive/scene/battle";
import { CAST } from "@/components/festive/scene/cast";
import { bearing, blink, carry, cheering, fist, gallop, idle, SALUTE, TALL } from "@/components/festive/scene/moves";
import { at, clamp, dot, during, fade, glow, line, loop, mix, poly, pulse, rand, replay, shape, star, TAU, tone, veil, type Box, type Ctx } from "@/components/festive/scene/pen";
import { grip, type Look, type Pose } from "@/components/festive/scene/people";
import { flag, ger, pine, pole, rays } from "@/components/festive/scene/props";
import { GROUND, K, person, stream, type Scene } from "@/components/festive/scene/scene";
import { silk } from "@/components/festive/scene/winter";
import { lamp } from "@/components/festive/scene/buddha";
import { ROLE } from "@/components/festive/scene/story/cast";
import { autumn, campfire, cloth, crowd, desk, edict, firework, horseman, khuree, KNEELING, land, main, moon, night, queue, room, SHADE, sheet, side, SITTING, square, stand, summer, telegraph, throne, trot, wagon, winter, wire } from "@/components/festive/scene/story/kit";

// Түүхийн бүлгүүд: тусгаар тогтнол, монгол цэрэг (1911–2011).

// ================= Тусгаар тогтнол =================

/** Нууц зөвлөгөөн: уулын модон дунд түүдэг тойрсон ноёд, лам нар; гурван элч сарны гэрэлд мордоно */
const council: Scene = {
  pose: 4,
  ...night({
    far: ["#26376e", 58, 120],
    near: ["#18244a", 34, 80],
    heaven: (c, w) => moon(c, w * 0.8, 24, 8),
    deco: (c, w) => { for (let i = 0, x = 4; x < w; i++, x += 13 + rand(i) * 12) if (Math.abs(x - w / 2) > 34) pine(c, x, 95 + rand(i + 3) * 4, 30 + rand(i + 1) * 26, i, false); },
  }),
  acts: [
    main(186, {
      live: (c, t) => {
        const y = GROUND - 3;
        const say = Math.sin(t * 0.8);
        // Цаана нь зогсоо ноён газрын зураг заан ярина
        const p: Pose = { ...idle(t, 1), turn: -0.2, nod: 0.12, arms: [[0.3, -0.12 + say * 0.1, 0.5], [-0.1, -0.4, 0.5]], open: "flat", shout: Math.sin(t * 7) > 0.35 };
        person(c, ROLE.noblePurple, 0, y - 7, 0.6, { ...p, hold: [null, (x, yy) => sheet(c, x - 2, yy + 3, 17, 13, -0.1, "#f3dfb0")] }, SHADE.night);
        for (const [look, x, s, i] of [[ROLE.nobleBlue, -50, 1, 2], [ROLE.lama, -27, 1, 3], [ROLE.lamaOld, 28, -1, 4], [ROLE.nobleGreen, 52, -1, 5]] as const)
          person(c, look, x, y + (Math.abs(x) > 40 ? 9 : 2), 0.66, { ...SITTING, ...idle(t, i), turn: s * (Math.abs(x) > 40 ? 0.72 : 0.4), nod: 0.06 + Math.max(0, Math.sin(t * 1.1 + i * 2)) * 0.1 }, SHADE.night);
        campfire(c, 0, GROUND + 11, 14, t);
      },
    }),
  ],
  mid: (c, w, t) => {
    const k = loop(t / 17 + 0.24, 1);
    for (let i = 0; i < 3; i++) {
      const go = k * 150 - i * 15;
      if (go < 0) continue;
      veil(c, Math.min(clamp(go / 8), clamp((132 - go) / 14)), (c) => horseman(c, [ROLE.nobleWinter, ROLE.lama, ROLE.crier][i], (["grey", "bay", "black"] as const)[i], w / 2 + 20 + go * 0.8, 93 - go * 0.05, 0.26, go * 0.8, { kind: "walk", shade: SHADE.night }));
    }
  },
};

/** Тунхаглал: цаст Хүрээнд зарлиг дуудан уншиж, олон баярлана; амбан тэргэтэйгээ холдоно */
const proclaim: Scene = {
  pose: 2.2,
  ...winter({ deco: (c, w) => khuree(c, w, true, 94) }),
  acts: [
    side(1, 52, { live: (c, t) => crowd(c, t, [[CAST.manWinter, -12, GROUND + 6, K, 0.8], [CAST.womanWinter, 14, GROUND + 9, K, 0.7]], "cheer", SHADE.snow) }),
    main(170, {
      still: (c) => {
        c.fillStyle = SHADE.snow;
        dot(c, 0, GROUND + 2, 34, 4);
        for (const [half, y, h, color] of [[30, GROUND - 3, 6, "#a8703f"], [24, GROUND - 8, 5.6, "#c28a52"]] as const) {
          c.fillStyle = fade(c, -half, 0, half, 0, tone(color, 0.16), color, tone(color, -0.26));
          c.fillRect(-half, y, half * 2, h);
        }
        pole(c, 25, GROUND - 6, 86, 1.9);
      },
      live: (c, t) => {
        flag(c, cloth("yellow"), 26, GROUND - 91, 46, t);
        const read = 0.5 + 0.5 * Math.sin(t * 0.7);
        const p: Pose = { ...idle(t), turn: 0, nod: mix(0.16, -0.04, read), arms: [[0.02, -0.12, 0.62], [0.02, -0.12, 0.62]], shout: Math.sin(t * 8) > 0.1 };
        person(c, ROLE.crier, 0, GROUND - 8, 0.68, carry(ROLE.crier, p, (x, y) => edict(c, x, y - 2, 21, 25)), SHADE.snow);
        crowd(c, t, [[CAST.boyWinter, -36, GROUND + 3, 0.6, 1.3], [CAST.manWinter, -58, GROUND + 6, 0.66, 1.1], [ROLE.lama, 42, GROUND + 3, 0.6, -1.3], [CAST.womanWinter, 62, GROUND + 6, 0.66, -1.1]], "cheer", SHADE.snow);
        crowd(c, t + 2, [[CAST.girlWinter, -76, GROUND + 12, 0.72, 1], [CAST.grandpaWinter, 80, GROUND + 12, 0.72, -1]], "clap", SHADE.snow);
      },
    }),
    side(2, 52, { live: (c, t) => crowd(c, t + 1, [[CAST.womanWinter, -12, GROUND + 8, K, -0.8], [CAST.kidWinter, 12, GROUND + 6, K, -0.8]], "cheer", SHADE.snow) }),
  ],
  mid: (c, w, t) => {
    const k = loop(t / 30 + 0.3, 1);
    const x = w * (0.42 - k * 0.6);
    veil(c, clamp((w * 0.42 - x) / 20), (c) => at(c, x, 97, 0.27, () => {
      at(c, 0, 0, 1, () => wagon(c, k * w * 2.2));
      at(c, 80, 0, 0.9, () => drawHorse(c, { ...HORSES.black, saddle: undefined }, { phase: (k * w * 0.6) / (STRIDE.walk * 0.243), kind: "walk" }));
    }, true));
  },
};

/** Богд хаан ширээнд заларна: түшмэд хадаг барин мөргөж, зул асна */
const enthrone: Scene = {
  pose: 3.4,
  ...room({ wall: ["#5e1420", "#8a2028", "#a63a2c"], floor: ["#8a3a2c", "#5e2320"], pillar: "#c22f2f", beam: ["#1f5a8a", "#ffcf5a", "#38a37a"], deco: (c, w) => {
    // Арын торгон хөшиг
    for (const s of [-1, 1]) {
      c.fillStyle = fade(c, w / 2 + s * 30, 0, w / 2 + s * 78, 0, "#f0b83a", "#c8862a");
      shape2(c, w / 2, s);
    }
  } }),
  acts: [
    side(1, 54, { live: (c, t) => { stand(c, t, ROLE.lama, -8, GROUND + 2, 4, { turn: 0.6, pray: true }, SHADE.floor); lampStand(c, 18, GROUND + 4, t); } }),
    main(182, {
      still: (c) => throne(c, 0, GROUND - 2, 1),
      live: (c, t) => {
        person(c, ROLE.bogd, 0, GROUND - 4, 0.64, { seat: 36, nod: 0.02 + Math.max(0, Math.sin(t * 0.9)) * 0.07, blink: blink(t, 1), arms: [[0.1, -0.62, 0.36], [0.1, -0.62, 0.36]], feet: [[0.05, 0.3, 0], [0.05, 0.3, 0]] }, "rgba(0,0,0,0)");
        for (const [look, x, i] of [[ROLE.highLama, -42, 1], [ROLE.lamaOld, 42, 2]] as const) stand(c, t, look, x, GROUND - 6, i, { turn: x < 0 ? 0.4 : -0.4, pray: true }, SHADE.floor, 0.62);
        for (const s of [-1, 1]) lampStand(c, s * 27, GROUND + 3, t + s);
        // Түшмэд ээлжлэн бөхийнө
        for (const [look, x, s, i] of [[ROLE.nobleBlue, -62, 1, 0], [ROLE.nobleGreen, 62, -1, 1]] as const) {
          const low = pulse(loop(t + i * 2.2, 6.6), 1, 4.4, 1.1);
          const p: Pose = { ...KNEELING, bow: 0.08 + low * 0.55, nod: low * 0.2, arms: [[-0.06, 0.12 - low * 0.3, 0.74], [-0.06, 0.12 - low * 0.3, 0.74]], open: "flat", blink: low > 0.5 };
          at(c, x, GROUND + 9, 0.66, () => {
            person(c, look, 0, 0, 1, p, SHADE.floor);
            const [hx, hy] = grip(look, p, 0);
            silk(c, hx - 1, hy + 1, t + i);
          }, s < 0);
        }
      },
    }),
    side(2, 54, { live: (c, t) => { lampStand(c, -18, GROUND + 4, t + 2); stand(c, t, ROLE.lamaYoung, 8, GROUND + 2, 5, { turn: -0.6, pray: true }, SHADE.floor); } }),
  ],
  mid: (c, w, t) => rays(c, w / 2, 42, 92, 20, "255,214,120", t * 0.08),
};
/** Сэнтийн хоёр талын хөшиг */
function shape2(c: Ctx, x: number, s: number) {
  c.beginPath();
  c.moveTo(x + s * 30, 11);
  c.quadraticCurveTo(x + s * 58, 26, x + s * 66, 88);
  c.lineTo(x + s * 80, 88);
  c.lineTo(x + s * 80, 11);
  c.closePath();
  c.fill();
}
function lampStand(c: Ctx, x: number, y: number, t: number) {
  desk(c, x, y, 13, 21, "#b3303a");
  lamp(c, x, y - 22, 9, t);
}

/** Ховд: их буу хэрмийг нураан, морин цэрэг довтолж, шар туг цайзын дээр мандана */
const khovd: Scene = {
  pose: 5.4,
  ...land({ sky: ["#3a78c2", "#9cc6ea", "#ffe3b0"], clouds: ["#ffffff", "#e6e2e2"], far: ["#8a93b4", 46, 130, "#f4efe6"], near: ["#a89a78", 22, 90], ground: ["#a8925c", "#d9bd7c", "#b0905a"], tuft: "#93804a" }),
  acts: [
    side(2, 48, { live: (c, t) => { shooter(c, ROLE.summerRed, -6, GROUND + 2, K, t, { every: SIEGE, shots: [0.4, 3.2, 5.6] }, STEPPE); } }),
    main(196, {
      still: fortress,
      live: (c, t) => {
        const k = loop(t, SIEGE * 2);
        const s = k - HIT;
        // Хоёр дахь сум хаалгыг онож, туг мандана
        const up = during(k, SIEGE + HIT + 0.5, SIEGE + HIT + 2.4);
        c.globalAlpha = Math.min(1, up * 4) * (1 - during(k, SIEGE * 2 - 0.5, SIEGE * 2));
        if (up) {
          line(c, "#8a5a34", 1.6, [62, 42], [62, 6]);
          flag(c, cloth("yellow"), 62.6, mix(32, 7, up), 32, t);
        }
        c.globalAlpha = 1;
        blast(c, 38, 90, s, 0.8, STEPPE.dirt, 3);
        blast(c, 60, 92, s - SIEGE, 1, STEPPE.dirt, 8);
        for (const [x, i] of [[34, 0], [84, 1]] as const) if (k < SIEGE + HIT) shootWall(c, x, 58, t, i);
        at(c, -50, 0, 1, () => battery(ROLE.summerBrown, ROLE.summerGreen)(c, t));
      },
    }),
  ],
  mid: (c, w, t) => {
    const speed = 62;
    stream(w, t, speed, ([[ROLE.summerBlue, "bay"], [ROLE.summerRed, "grey"], [ROLE.summerGreen, "chestnut"]] as const).map(([look, coat], i) => [i * 42, (x: number) => {
      if (x > w * 0.72) return;
      c.globalAlpha = clamp((w * 0.72 - x) / 22);
      gallop(c, `hovd${i}`, look, coat, x, 97 + (i % 2) * 2, 0.36, t * speed, i, { puff: `rgba(${STEPPE.puff},.8)`, box: TALL, pose: (own, q) => ({ arms: [[0.2, 0.86 + Math.sin(q) * 0.06, 0.2], [-0.05, -0.36, 0.6]], shout: true, hold: [(hx, hy) => sabre(own, hx, hy, -1.2 + Math.sin(q) * 0.24), null] }) });
      c.globalAlpha = 1;
    }] as const), 240, 50);
  },
};
/** Шавар хэрэмтэй цайз: баруун талд; хаалга нь 60-д */
function fortress(c: Ctx) {
  c.fillStyle = SHADE.dry;
  dot(c, 62, 97, 48, 4);
  const mud = fade(c, 0, 58, 0, 97, "#c9a878", "#a8845a");
  c.fillStyle = mud;
  c.fillRect(20, 64, 80, 33);
  for (let x = 20; x < 100; x += 7) c.fillRect(x, 60, 4, 5);
  c.fillStyle = "rgba(90,60,30,.3)";
  for (let i = 0; i < 16; i++) c.fillRect(22 + rand(i) * 74, 68 + rand(i + 5) * 26, 5, 0.9);
  // Хаалганы цамхаг
  c.fillStyle = fade(c, 46, 0, 76, 0, "#d8b684", "#b58f62", "#8f6c46");
  c.fillRect(46, 52, 30, 45);
  c.fillStyle = "#5a3a24";
  shape(c, "M54 97 L54 80 Q61 72 68 80 L68 97 Z");
  c.fillStyle = "#4f6a62";
  shape(c, "M41 53 Q48 51 52 44 L70 44 Q74 51 81 53 L79 55 L43 55 Z");
  c.fillStyle = "#c9a878";
  for (const [x, w] of [[20, 10], [92, 10]]) {
    c.fillRect(x - 2, 56, w + 2, 41);
    for (let i = 0; i < 2; i++) c.fillRect(x - 2 + i * 8, 52, 4, 5);
  }
}
/** Хэрмэн дээрээс буудах гал */
function shootWall(c: Ctx, x: number, y: number, t: number, i: number) {
  const s = loop(t + i * 1.3, 2.6);
  c.fillStyle = "#4a4238";
  dot(c, x, y - 2, 2, 2.4);
  dot(c, x, y + 2, 3, 3);
  if (s < 0.12) { c.fillStyle = "#ffd36b"; star(c, x - 6, y - 1, 4, 0, 0.4, 6); }
  if (s < 1.2) { c.fillStyle = `rgba(240,240,245,${0.6 * (1 - s / 1.2)})`; dot(c, x - 6 - s * 5, y - 2 - s * 5, 2 + s * 4); }
}

/** Хиагтын гэрээ: гурван талын төлөөлөгч ээлжлэн гарын үсэг зурна */
const treaty: Scene = {
  pose: 2,
  ...room({ wall: ["#2f4a52", "#45656c", "#5a7c80"], floor: ["#8a5f3e", "#5f3d28"], span: [104, 70], pillar: "#3a565e", beam: ["#2a3f46", "#c9a25e", "#d8c08a"], deco: (c, w) => {
    // Газрын зураг, цонхоор орох гэрэл
    at(c, w / 2, 40, 1, () => {
      c.fillStyle = "#6b4a2e";
      c.fillRect(-41, -23, 82, 45);
      c.fillStyle = "#f0dfb4";
      c.fillRect(-38, -20, 76, 39);
      c.fillStyle = "#cdb884";
      shape(c, "M-36 12 Q-20 4 -6 10 Q10 18 36 8 L38 19 L-38 19 Z");
      c.fillStyle = "#d9a24e";
      shape(c, "M-30 -4 Q-24 -10 -16 -7 Q-10 -12 -3 -13 Q2 -8 9 -8 Q16 -7 19 -11 Q27 -7 28 -1 Q20 3 14 8 Q2 13 -9 9 Q-20 6 -25 1 Z");
    });
    for (const s of [-1, 1]) {
      const x = w / 2 + s * 66;
      c.fillStyle = "#dff0ff";
      c.fillRect(x - 11, 20, 22, 42);
      c.strokeStyle = "#e9e2d2";
      c.lineWidth = 2;
      c.strokeRect(x - 11, 20, 22, 42);
      c.lineWidth = 1.2;
      line(c, "#e9e2d2", 1.2, [x, 20], [x, 62]);
      line(c, "#e9e2d2", 1.2, [x - 11, 38], [x + 11, 38]);
    }
  } }),
  acts: [
    side(1, 46, { live: (c, t) => { stand(c, t, ROLE.nobleGreen, 0, GROUND + 4, 7, { turn: 0.5, arms: [[-0.08, -0.62, 0.36], [-0.08, -0.62, 0.36]] }, SHADE.floor); } }),
    main(176, {
      live: (c, t) => {
        const turn = loop(t, 9);
        for (const [look, x, i, face] of [[ROLE.nobleBlue, -48, 0, 0.3], [ROLE.envoy, 0, 1, 0], [ROLE.envoyDark, 48, 2, -0.3]] as const) {
          const sign = pulse(turn, i * 3 + 0.3, i * 3 + 2.8, 0.4);
          const wag = Math.sin(t * 9) * 0.03 * sign;
          const p: Pose = { ...idle(t, i), seat: 28, turn: face, nod: 0.05 + sign * 0.24, bow: sign * 0.16, look: (1 - sign) * (1 - Math.floor(turn / 3) - (1 - i)) * -0.34, arms: [[-0.14, -0.4, 0.52], [-0.12 + wag, -0.34 - sign * 0.1, 0.5 + sign * 0.1]], hold: [null, sign > 0.2 ? (hx, hy) => { line(c, "#f4f0e6", 1.4, [hx - 2, hy + 5], [hx + 4, hy - 9]); } : null], open: sign > 0.2 ? undefined : "flat" };
          person(c, look, x, GROUND - 4, 0.72, p, SHADE.floor);
        }
      },
      over: (c) => {
        desk(c, 0, GROUND + 9, 152, 30, "#2f6a4e", "#e8c46a");
        for (const x of [-48, 0, 48]) sheet(c, x, GROUND - 21, 19, 5.4, 0, "#fffaf0");
        for (const x of [-25, 25]) { c.fillStyle = "#26304a"; c.fillRect(x - 2.4, GROUND - 27, 4.8, 5.4); }
      },
    }),
    side(2, 46, { live: (c, t) => stand(c, t, ROLE.member, 0, GROUND + 4, 8, { turn: -0.5, arms: [[-0.08, -0.62, 0.36], [-0.08, -0.62, 0.36]] }, SHADE.floor) }),
  ],
};

const HOST: readonly (readonly [Look, keyof typeof HORSES])[] = [[ROLE.commander, "grey"], [ROLE.summerRed, "bay"], [ROLE.summerBlue, "chestnut"], [ROLE.summerBrown, "black"], [ROLE.summerGreen, "dun"]];
/** Журамт цэрэг Нийслэл хүрээнд: улаан тугтай цуваа, хадаг өргөн угтсан олон */
const enter: Scene = {
  pose: 4.6,
  ...summer({ deco: (c, w) => khuree(c, w, false, 95) }),
  acts: [
    main(196, {
      live: (c, t) => {
        // Урд эгнээнд угтагчид
        for (const [look, x, s, i] of [[CAST.woman, -84, 1, 1], [CAST.grandpa, 84, -1, 2]] as const) {
          const p: Pose = { ...idle(t, i), turn: 0.8, bow: 0.1, arms: [[-0.06, 0.14 + Math.sin(t * 1.4 + i) * 0.04, 0.74], [-0.06, 0.14 + Math.sin(t * 1.4 + i) * 0.04, 0.74]], open: "flat", smile: true };
          at(c, x, GROUND + 13, K, () => {
            person(c, look, 0, 0, 1, p, SHADE.grass);
            const [hx, hy] = grip(look, p, 0);
            silk(c, hx - 1, hy + 1, t + i);
          }, s < 0);
        }
      },
    }),
    side(1, 50, { live: (c, t) => crowd(c, t, [[CAST.girl, -10, GROUND + 12, K, -0.4], [ROLE.novice, 12, GROUND + 13, K, -0.4]], "wave") }),
    side(2, 50, { live: (c, t) => crowd(c, t + 1, [[CAST.boy, 0, GROUND + 12, K, 0.2]], "cheer") }),
  ],
  mid: (c, w, t) => {
    const speed = 17;
    stream(w, t, speed, HOST.map(([look, coat], i) => [(4 - i) * 50, (x: number) => trot(c, `enter${i}`, look, coat, x, 104 + (i % 2) * 2, 0.62, t * speed, i, {
      box: i === 1 ? [-70, -194, 96, 8] : undefined,
      pose: (own, q) => i === 1 ? bearing(q, (hx, hy) => { line(own, "#c9a25e", 2.4, [hx - 2, hy + 38], [hx + 3, hy - 46]); flag(own, cloth("red"), hx + 3, hy - 46, 62, q / 5, -1); })
        : i === 0 ? { arms: [[-0.05, -0.36, 0.6], [0.4 + Math.sin(q) * 0.12, 0.62, 0.16]], open: true, smile: true }
        : { arms: undefined, look: Math.sin(q) * 0.12 },
    })] as const), 262, 60);
  },
};

/** 1945 оны санал хураалт: хүмүүс дараалан хурууны хээгээ дарна, самбар дүүрнэ */
const plebiscite: Scene = {
  pose: 5,
  ...autumn({ deco: (c, w) => { ger(c, w / 2 - 74, 96, 58, false); ger(c, w / 2 + 104, 95, 50, false); } }),
  acts: [
    main(196, {
      still: (c) => {
        // Самбар, далбаа
        pole(c, 25, GROUND - 2, 88, 1.6);
        c.fillStyle = "#7a5230";
        c.fillRect(52, 34, 3, 64);
        c.fillRect(91, 34, 3, 64);
        c.fillRect(50, 30, 46, 44);
        c.fillStyle = "#fff8e6";
        c.fillRect(53, 33, 40, 38);
      },
      live: (c, t, { flag: image }) => {
        flag(c, cloth("star", image), 26, GROUND - 90, 34, t);
        const y = GROUND + 7;
        stand(c, t, ROLE.member, 44, y - 7, 3, { seat: 28, turn: -0.35, nod: 0.12, arms: [[-0.12, -0.42, 0.5], [-0.12, -0.42 + Math.sin(t * 7) * 0.02, 0.5]], hold: [null, (x, yy) => line(c, "#26304a", 1.4, [x - 2, yy + 4], [x + 3, yy - 6])] }, SHADE.dry, 0.68);
        const { n, q } = queue(c, t, [ROLE.herder, CAST.womanWinter, ROLE.signalman, CAST.grandpaWinter, CAST.manWinter, CAST.grandmaWinter, ROLE.lama], {
          stop: 12, gap: 25, seconds: 3, count: 4, y, k: 0.7, shade: SHADE.dry, away: 0,
          act: (_, k) => { const press = pulse(k, 0.12, 0.95, 0.3); return { bow: press * 0.34, nod: press * 0.16, arms: [[0.02, -0.5 * press - 0.4, 0.2 + press * 0.62], null] }; },
        });
        // Хурууны хээнүүд: дарах бүрд нэг нэмэгдэнэ
        const all = 40;
        const full = loop(n + 17, all);
        for (let i = 0; i <= full; i++) {
          const fresh = i === full ? clamp((q - 0.5) * 4) : 1;
          c.fillStyle = `rgba(200,32,47,${fresh * 0.92})`;
          dot(c, 57 + (i % 8) * 4.6, 37.6 + Math.floor(i / 8) * 7, 1.5, 2);
        }
        desk(c, 27, GROUND + 10, 36, 25, "#b3262e");
        sheet(c, 21, GROUND - 16, 13, 3.6, 0, "#fffaf0");
        c.fillStyle = "#c8202f";
        dot(c, 33, GROUND - 17, 2.6, 1.1);
      },
    }),
  ],
};

const FLAGS = [["#2f7fd0", "#ffffff", "#2f7fd0"], ["#38a05a", "#ffffff", "#e2404a"], ["#ffd34d", "#2f6fc4", "#ffd34d"], ["#ffffff", "#e2404a", "#ffffff"], ["#38a05a", "#ffd34d", "#e2404a"], ["#e2404a", "#ffffff", "#2f6fc4"]] as const;
function strip(c: Ctx, colors: readonly string[], x: number, y: number, w: number, t: number) {
  const h = w * 0.6;
  for (let i = 0; i < 7; i++) {
    const lift = Math.sin(t * 5 - i * 0.8) * i * 0.13;
    colors.forEach((color, j) => { c.fillStyle = color; c.fillRect(x + (i * w) / 7, y + (j * h) / 3 + lift, w / 7 + 0.2, h / 3 + 0.2); });
  }
}
/** НҮБ: өндөр шилэн байшин, далбаануудын дунд Монголын далбаа мандана */
const nations: Scene = {
  pose: 7,
  ...land({ sky: ["#1f6fc4", "#7cbcf0", "#eaf6ff"], clouds: ["#ffffff", "#d6e8f8"], ground: ["#7f9fb8", "#c9d4dc", "#a3b1bd"], deco: (c, w) => {
    // Алсын өндөр барилгууд
    for (let i = 0, x = -4; x < w; i++, x += 13 + rand(i) * 8) { c.fillStyle = i % 2 ? "#9fb6cc" : "#8fa8c2"; c.fillRect(x, 92 - 16 - rand(i + 4) * 24, 12, 20 + rand(i + 4) * 24); }
    c.fillStyle = "#d9e1e8";
    c.fillRect(0, 90, w, 31);
    c.fillStyle = "#b9c6d2";
    c.fillRect(0, 90, w, 1.6);
  } }),
  acts: [
    side(1, 50, { live: (c, t) => crowd(c, t, [[ROLE.worldIndia, -9, GROUND + 8, K, 0.4], [ROLE.envoy, 13, GROUND + 10, K, 0.4]], "clap", SHADE.snow) }),
    main(190, {
      still: (c) => {
        // Нарийн бичгийн дарга нарын байшин, чуулганы танхим
        c.fillStyle = "rgba(40,60,90,.22)";
        dot(c, 0, 92, 84, 4);
        c.fillStyle = fade(c, -66, 0, -30, 0, "#bfe0f5", "#7fb6da", "#5f97c0");
        c.fillRect(-66, 8, 36, 84);
        c.fillStyle = "rgba(255,255,255,.45)";
        for (let y = 12; y < 90; y += 3.4) c.fillRect(-66, y, 36, 0.8);
        c.fillStyle = "#eef3f7";
        c.fillRect(-69, 6, 3, 86);
        c.fillRect(-30, 6, 3, 86);
        c.fillStyle = "#f4f7fa";
        shape(c, "M-26 92 L-26 70 Q14 52 80 64 L80 92 Z");
        c.fillStyle = "#cfdbe6";
        shape(c, "M-26 92 L-26 78 Q14 70 80 76 L80 92 Z");
        c.fillStyle = "#e3ebf2";
        c.beginPath();
        c.ellipse(28, 60, 17, 8, 0, Math.PI, 0);
        c.fill();
        for (let i = 0; i < 6; i++) pole(c, -84 + i * 34 + (i > 2 ? -2 : 0), 97, 44, 1);
        pole(c, 0, GROUND + 3, 92, 1.9);
      },
      live: (c, t, { flag: image }) => {
        FLAGS.forEach((colors, i) => strip(c, colors, -83.4 + i * 34 + (i > 2 ? -2 : 0), 54, 15, t + i));
        const k = loop(t, 16);
        const up = during(k, 0.6, 5);
        c.globalAlpha = Math.min(during(k, 0, 0.6), 1 - during(k, 15.3, 16));
        flag(c, cloth("star", image), 1, mix(62, 13, up), 50, t);
        c.globalAlpha = 1;
        crowd(c, t, [[ROLE.worldEurope, -66, GROUND + 9, 0.68, 0.5], [ROLE.envoyDark, -42, GROUND + 5, 0.66, 0.5], [ROLE.memberDeel, 44, GROUND + 5, 0.66, -0.5], [ROLE.worldAfrica, 68, GROUND + 9, 0.68, -0.5]], "clap", SHADE.snow);
      },
    }),
    side(2, 50, { live: (c, t) => crowd(c, t + 1, [[ROLE.memberWoman, -10, GROUND + 10, K, -0.4], [ROLE.worldLatin, 12, GROUND + 8, K, -0.4]], "clap", SHADE.snow) }),
  ],
  back: (c, w, t) => {
    for (let i = 0; i < 3; i++) at(c, loop(t * 16 + i * w * 0.37, w + 40) - 20, 22 + i * 7 + Math.sin(t * 1.4 + i * 2) * 4, 0.36, () => drawDove(c, t + i * 0.3));
  },
};

const SHELLS = ["255,214,110", "120,210,255", "255,130,160", "150,240,170", "255,170,90"];
/** Баярын буудлага: өвлийн орой талбайд цугларсан олон */
const fireworks: Scene = {
  pose: 3.05,
  ...square({ sky: ["#070c2c", "#182560", "#4a4f92"], dim: "rgba(16,24,84,.5)", lit: true, snow: true, stars: 46 }),
  acts: [
    side(1, 52, { live: (c, t) => crowd(c, t, [[CAST.womanWinter, -10, GROUND + 9, K, 0.4], [CAST.kidWinter, 13, GROUND + 11, K, 0.3]], "wave", SHADE.night) }),
    main(176, {
      live: (c, t) => {
        crowd(c, t, [[CAST.manWinter, -58, GROUND + 4, 0.62, 0.5], [CAST.grandmaWinter, -34, GROUND + 3, 0.6, 0.3], [CAST.womanWinter, 36, GROUND + 3, 0.6, -0.3], [CAST.grandpaWinter, 60, GROUND + 4, 0.62, -0.5]], "clap", SHADE.night);
        crowd(c, t, [[CAST.boyWinter, -74, GROUND + 13, K, 0.5], [CAST.girlWinter, 76, GROUND + 13, K, -0.5]], "cheer", SHADE.night);
        // Далбаагаа барьсан хүү аавынхаа дэргэд
        const p: Pose = { ...idle(t, 3), turn: 0, arms: [null, [0.24, 0.62 + Math.sin(t * 4) * 0.05, 0.2]], smile: true, open: true };
        person(c, CAST.kidWinter, -4, GROUND + 13, 0.78, { ...p, hold: [null, (x, y) => { line(c, "#e8c98a", 2.4, [x, y + 7], [x, y - 40]); flag(c, stateFlag(), x, y - 40, 34, t); }] }, SHADE.night);
      },
    }),
    side(2, 52, { live: (c, t) => crowd(c, t + 1, [[CAST.manWinter, -10, GROUND + 9, K, -0.4], [CAST.boyWinter, 13, GROUND + 11, K, -0.3]], "cheer", SHADE.night) }),
  ],
  back: (c, w, t, { flag: image }) => {
    national = image;
    const every = 1.15;
    for (let i = 0; i < 4; i++) {
      const n = Math.floor(t / every) - i;
      const s = t - n * every - 0.7;
      const seed = loop(n, 97);
      firework(c, w * (0.12 + rand(seed + 3) * 0.76), 18 + rand(seed + 9) * 26, s, 24 + rand(seed + 5) * 12, SHELLS[loop(n, SHELLS.length)], rand(seed) * 3);
    }
  },
};
let national: CanvasImageSource | null = null;
const stateFlag = () => national;

// ================= Монгол цэрэг =================

const RANK: readonly Look[] = [ROLE.herderRed, ROLE.herderBlue, ROLE.herderGreen, ROLE.herder];
/** Ардын журамт цэрэг тангараглана: жанжин сэлмээ өргөж, цэргүүд «ура» дуудна */
const oath: Scene = {
  pose: 2.5,
  ...winter({ sky: ["#29478c", "#8f8fc4", "#ffc58a"], deco: (c, w) => { for (let i = 0, x = 6; x < w; i++, x += 20 + rand(i) * 22) pine(c, x, 94 + rand(i + 3) * 2, 20 + rand(i + 1) * 16, i); ger(c, w / 2 - 92, 96, 44); ger(c, w / 2 + 100, 95, 40); } }),
  acts: [
    side(1, 50, { live: (c, t) => muster(c, t, [[CAST.fighterGreen, 0, GROUND + 5]]) }),
    main(188, {
      still: (c) => pole(c, 6, GROUND - 4, 92, 1.9, "#ffd34d"),
      live: (c, t) => {
        flag(c, cloth("red"), 7, GROUND - 95, 50, t);
        muster(c, t, RANK.map((look, i) => [look, 24 + i * 19.4, GROUND + (i % 2) * 5] as const));
        // Жанжин: морин дээрээс сэлмээ өргөнө
        const up = pulse(loop(t, 5), 0.8, 3.8, 0.7);
        horseman(c, ROLE.commander, "grey", -52, GROUND + 11, 0.68, 0, { kind: "stand", shade: SHADE.snow, pose: {
          turn: 0.8, arms: [[mix(-0.05, 0.24, up), mix(-0.3, 0.66, up), mix(0.6, 0.36, up)], [-0.05, -0.36, 0.6]], shout: up > 0.5 && Math.sin(t * 8) > -0.2, blink: blink(t),
          hold: [(x, y) => sabre(c, x, y, mix(-0.9, -0.95, up)), null],
        } });
      },
    }),
    side(2, 50, { live: (c, t) => muster(c, t, [[CAST.fighterRed, -10, GROUND + 5], [CAST.fighterBrown, 12, GROUND + 1]]) }),
  ],
};
/** Буугаа босоо барьсан цэргүүд ээлжгүй нэгэн зэрэг «ура» дуудан өргөнө */
function muster(c: Ctx, t: number, list: readonly (readonly [Look, number, number])[]) {
  const up = pulse(loop(t, 5), 1.7, 3.7, 0.3);
  list.forEach(([look, x, y], i) => {
    const p: Pose = { ...idle(t, i), turn: -0.42, look: -0.2, arms: [[mix(0.1, 0.24, up), mix(-0.62, 0.34, up), mix(0.3, 0.4, up)], null], shout: up > 0.5 && Math.sin(t * 8 + i) > -0.3 };
    person(c, look, x, y, 0.66, { ...p, hold: [(hx, hy) => { c.save(); c.translate(hx, hy); c.rotate(-Math.PI / 2 + up * 0.16); rifle(c, "old"); c.restore(); }, null] }, SHADE.snow);
  });
}

/** Хиагт: хотын хаалга руу довтолно */
const khiagta: Scene = {
  pose: 0.74,
  ...winter({ sky: ["#1b2a62", "#6a6fae", "#ffab72"], far: ["#6c80b8", 40, 120, "#e8ecff"], deco: (c, w) => town(c, w) }),
  acts: [
    side(2, 50, { live: (c, t) => { shooter(c, CAST.fighterRed, -8, GROUND - 1, K, t, { every: 4.4, shots: [0.9, 3.1] }); shooter(c, CAST.fighterGreen, 6, GROUND + 6, K, t, { kneel: true, every: 5.2, shots: [0.3, 2.4] }); } }),
    main(148, {
      live: (c, t) => {
        at(c, -26, 0, 1, () => duel(CAST.fighterBlue, "grey", CAST.foe, "black")(c, t));
        at(c, 52, 0, 1, () => foes(CAST.foe)(c, t));
      },
    }),
  ],
  mid: (c, w, t) => {
    const speed = 70;
    stream(w, t, speed, ([[CAST.fighterRed, "bay"], [CAST.fighterBrown, "dun"], [CAST.fighterGreen, "chestnut"]] as const).map(([look, coat], i) => [i * 40, (x: number) => gallop(c, `hiagt${i}`, look, coat, x, 97 + (i % 2) * 2, 0.4, t * speed, i, { box: TALL, pose: (own, q) => i === 1 ? bearing(q, (hx, hy) => { line(own, "#c9a25e", 2.4, [hx - 2, hy + 34], [hx + 3, hy - 50]); flag(own, cloth("red"), hx + 3, hy - 50, 64, q / 5, -1); }) : { arms: [[0.2, 0.86, 0.2], [-0.05, -0.36, 0.6]], shout: true, hold: [(hx, hy) => sabre(own, hx, hy, -1.2 + Math.sin(q) * 0.24), null] } })] as const), 230, 60);
  },
};
/** Модон хашаат худалдааны хот: асгарсан гал, утаатай */
function town(c: Ctx, w: number) {
  const x = w * 0.66;
  for (let i = 0; i < 6; i++) {
    const [bx, h] = [x - 58 + i * 24, 15 + rand(i) * 8];
    c.fillStyle = ["#7a5a48", "#8a6a54", "#6b4c40"][i % 3];
    c.fillRect(bx, 92 - h, 20, h);
    c.fillStyle = "#ffffff";
    poly(c, [[bx - 2, 92 - h], [bx + 10, 82 - h], [bx + 22, 92 - h]]);
    c.fillStyle = "#ffc566";
    c.fillRect(bx + 4, 97 - h, 4, 4.6);
    c.fillRect(bx + 12, 97 - h, 4, 4.6);
  }
  c.fillStyle = "#6b4a34";
  c.fillRect(x - 74, 86, 158, 10);
  c.fillStyle = "#825c40";
  for (let i = 0; i < 40; i++) if (Math.abs(i - 9) > 2) poly(c, [[x - 74 + i * 4, 96], [x - 74 + i * 4, 85], [x - 72.4 + i * 4, 82.6], [x - 70.8 + i * 4, 85], [x - 70.8 + i * 4, 96]]);
  // Хаалганы цамхаг
  c.fillStyle = "#8f3b30";
  c.fillRect(x - 47, 68, 5, 28);
  c.fillRect(x - 27, 68, 5, 28);
  c.fillRect(x - 47, 66, 25, 8);
  c.fillStyle = "#3f5a56";
  shape(c, `M${x - 56} 67 Q${x - 50} 65 ${x - 46} 57 L${x - 23} 57 Q${x - 19} 65 ${x - 13} 67 Z`);
  c.fillStyle = "#ffffff";
  shape(c, `M${x - 47} 58.4 L${x - 46} 56 L${x - 23} 56 L${x - 22} 58.4 Z`);
}

/** Холбооны тусгай суман: шон дээр гарсан утасчин, хонгио тайлагч, морз цохигч; дохио утсаар гүйнэ */
const wires: Scene = {
  pose: 3.3,
  ...autumn({ sky: ["#3a6fb8", "#a4c8ea", "#ffe0b4"], deco: (c, w) => {
    ger(c, w / 2 + 104, 95, 46, false);
    for (let i = -2; i <= 2; i++) telegraph(c, w / 2 + i * 92, 100, 88);
  } }),
  acts: [
    main(184, {
      still: (c) => {
        // Ширээ, морзын аппарат
        desk(c, 62, GROUND + 8, 36, 22, "#5a6a4a", "#8a9a6a");
      },
      live: (c, t) => {
        // Шон дээрх утасчин
        const knock = Math.max(0, Math.sin(t * 5)) ** 3;
        person(c, ROLE.signalman, -8, 78, 0.6, { ...idle(t, 1), turn: 0.7, look: 0.1, nod: -0.2, feet: [[0.02, 0.1, 0.12], [0.02, 0.06, 0]], arms: [[-0.05, 0.5, 0.5], [0.02, 0.44 + knock * 0.16, 0.56]], hold: [fist, (x, y) => { c.save(); c.translate(x, y); c.rotate(-0.4 - knock * 0.7); line(c, "#8a5a34", 2, [0, 4], [0, -12]); c.fillStyle = "#59636f"; c.fillRect(-4.6, -14.6, 9.2, 4); c.restore(); }] }, "rgba(0,0,0,0)");
        line(c, "#5a3a22", 1.6, [-7, 50], [2, 47], [1.4, 53], [-6, 54]);
        // Хонгио эргүүлж утас тайлагч
        const spin = t * 1.5;
        at(c, -62, GROUND + 7, 1, () => {
          c.fillStyle = SHADE.dry;
          dot(c, 0, 1, 20, 3);
          line(c, "#6b4326", 2, [-9, 0], [0, -15], [9, 0]);
          c.fillStyle = "#a8703f";
          dot(c, 0, -15, 13);
          c.fillStyle = "#3a3d46";
          dot(c, 0, -15, 10);
          c.strokeStyle = "#5a5f6c";
          c.lineWidth = 0.7;
          for (const r of [4, 6, 8]) { c.beginPath(); c.arc(0, -15, r, 0, TAU); c.stroke(); }
          c.fillStyle = "#c9a25e";
          for (let i = 0; i < 4; i++) dot(c, Math.cos(spin + (i * TAU) / 4) * 11.4, -15 + Math.sin(spin + (i * TAU) / 4) * 11.4, 1.1);
        });
        const [hx, hy] = [-62 + Math.cos(spin) * 6, GROUND - 8 + Math.sin(spin) * 6];
        person(c, ROLE.signalmanTan, -84, GROUND + 7, 0.68, { turn: 0.84, bow: 0.34, squat: 0.1, blink: blink(t, 2), feet: [[0.04, -0.16, 0], [0.04, 0.16, 0]], grab: [[(hx + 84) / 0.68, (hy - GROUND - 7) / 0.68, 4], null], arms: [null, [0.1, -0.7, 0.4]] }, SHADE.dry);
        wire(c, [-50, GROUND - 9], [-3, 26], 12, "#2c2f38", 0.9);
        // Морз цохигч: чагнуултай, сандал дээр
        const beat = Math.sin(t * 11) > 0.1 && Math.sin(t * 1.7) > -0.5;
        const p: Pose = { ...idle(t, 4), seat: 25, turn: 0.7, bow: 0.16, nod: 0.16, arms: [[-0.04, -0.34, 0.64], [-0.02, -0.36 - (beat ? 0.04 : 0), 0.62]], open: "flat" };
        c.fillStyle = "#8a5a34";
        c.fillRect(34, GROUND - 12, 14, 3);
        c.fillRect(35, GROUND - 10, 2.4, 16);
        c.fillRect(45, GROUND - 10, 2.4, 16);
        person(c, ROLE.trooper, 40, GROUND + 6, 0.68, p, SHADE.dry);
        c.fillStyle = "#c9a25e";
        c.fillRect(60, GROUND - 17, 12, 2.4);
        line(c, "#3a3d46", 1.6, [61, GROUND - 18.4 + (beat ? 1 : 0)], [71, GROUND - 19.4]);
        c.fillStyle = "#26304a";
        dot(c, 61, GROUND - 19 + (beat ? 1 : 0), 1.7, 1.1);
        if (beat) { c.fillStyle = "#ffe27a"; star(c, 70, GROUND - 20, 3, t * 9, 0.3, 6); }
        // Аппаратаас шон хүртэлх утас: дохио
        wire(c, [72, GROUND - 17], [92, 17], 16, "#2c2f38", 0.9, [loop(t * 0.9, 1)]);
      },
    }),
  ],
  mid: (c, w, t) => {
    for (let i = -3; i <= 2; i++)
      for (const [dx, y] of [[-10, 14.4], [10, 14.4]] as const) wire(c, [w / 2 + i * 92 + dx, y], [w / 2 + (i + 1) * 92 + dx, y], 5, "rgba(44,47,56,.85)", 0.7, dx > 0 && i !== -1 ? [loop(t * 0.8 - i * 0.5, 2.2), loop(t * 0.8 - i * 0.5 + 0.3, 2.2)] : []);
  },
};

/** 1930-аад оны танк: (0, 0) — гинжнийх нь доор, урт нь 100 */
function tank(c: Ctx, go: number, s: number, t: number) {
  const kick = s > 0 && s < 0.6 ? (1 - s / 0.6) ** 2 : 0;
  c.fillStyle = "rgba(20,30,20,.3)";
  dot(c, 0, 1, 54, 4);
  c.save();
  c.translate(-kick * 2, Math.sin(t * 16) * 0.25);
  line(c, "#39442a", 3.2, [16, -43], [50 - kick * 5, -45]);
  c.fillStyle = fade(c, 0, -54, 0, -36, "#8a9a5e", "#5f6d3e");
  shape(c, "M-18 -36 L-17 -50 Q-16 -53 -12 -53 L12 -53 Q18 -52 20 -46 L22 -36 Z");
  c.fillStyle = "#4a5632";
  c.fillRect(-13, -56, 13, 3.4);
  c.fillStyle = fade(c, 0, -37, 0, -16, "#7f8f56", "#5a683a");
  shape(c, "M-50 -20 L-46 -33 L-24 -37 L26 -37 L46 -26 L50 -18 Z");
  c.fillStyle = "#d8323c";
  star(c, 2, -44, 4.4);
  c.restore();
  c.fillStyle = "#2a2f22";
  c.beginPath();
  c.roundRect(-52, -21, 104, 21, 10);
  c.fill();
  for (let i = 0; i < 5; i++) {
    c.fillStyle = "#4f5b36";
    dot(c, -37 + i * 18.5, -10, 8.2);
    c.fillStyle = "#7a8a52";
    dot(c, -37 + i * 18.5, -10, 4);
    c.fillStyle = "#2a2f22";
    const a = go / 8;
    dot(c, -37 + i * 18.5 + Math.cos(a) * 5.8, -10 + Math.sin(a) * 5.8, 1.1);
  }
  c.fillStyle = "#6a7a48";
  for (let i = 0; i < 17; i++) c.fillRect(-48 + loop(i * 6 + go, 100), -21.6, 3, 1.6);
}
/** Хоёр далавчит онгоц: баруун тийш */
function biplane(c: Ctx, t: number) {
  c.fillStyle = "#4f6a3e";
  shape(c, "M-24 -3 L-30 -11 L-25 -11 L-17 -4 Z");
  c.fillStyle = fade(c, 0, -7, 0, 6, "#7f9a5e", "#4f6a3e");
  shape(c, "M22 0 Q22 -6 14 -6 L-24 -3.6 L-26 0 L10 6 Q21 6 22 0 Z");
  c.fillStyle = "#26304a";
  dot(c, -1, -6.4, 3, 2.4);
  for (const x of [-3, 9]) line(c, "#c9b48a", 0.8, [x, -11], [x - 2, 5]);
  c.fillStyle = "#6f8a50";
  c.beginPath();
  c.roundRect(-8, -13.6, 24, 3, 1.4);
  c.roundRect(-10, 4.4, 22, 3, 1.4);
  c.fill();
  c.fillStyle = "#d8323c";
  star(c, 3, -12, 2.6);
  line(c, "#2a2f22", 1.2, [5, 7], [7, 11]);
  c.fillStyle = "#2a2f22";
  dot(c, 7, 12, 2.4);
  c.fillStyle = "rgba(230,240,250,.5)";
  dot(c, 24, 0, 1.2, 9 * Math.abs(Math.sin(t * 40)) + 3);
}
/** Халхын гол: танк, морин цэрэг, хоёр далавчит онгоцууд */
const khalkhin: Scene = {
  pose: 2.1,
  ...summer({ ground: ["#8a9a4e", "#c9c069", "#93924a"], tuft: "#7f8a3e", near: ["#8a8f5c", 20, 100], deco: (c, w) => {
    // Гол, элсэн манхан
    c.fillStyle = "#e6cf96";
    dot(c, w * 0.8, 94, 50, 7);
    c.fillStyle = fade(c, 0, 92, 0, 98, "#8fd0f5", "#4f9fd8");
    c.beginPath();
    c.moveTo(0, 95);
    c.bezierCurveTo(w * 0.25, 90, w * 0.4, 99, w * 0.62, 95);
    c.bezierCurveTo(w * 0.8, 91.6, w * 0.9, 96, w, 93.6);
    c.lineTo(w, 97);
    c.bezierCurveTo(w * 0.9, 99.4, w * 0.8, 95.6, w * 0.62, 99.4);
    c.bezierCurveTo(w * 0.4, 103, w * 0.25, 94, 0, 99);
    c.fill();
  } }),
  acts: [
    side(2, 50, { live: (c, t) => shooter(c, ROLE.rifleman, 0, GROUND + 4, K, t, { every: 3.6, shots: [0.6, 2.2] }, STEPPE) }),
    main(186, {
      live: (c, t) => {
        const s = loop(t, SIEGE) - 1.3;
        const go = Math.sin(t * 0.35) * 10;
        at(c, -34 + go, GROUND + 6, 0.72, () => tank(c, go / 0.72, s, t));
        shotFire(c, 4 + go, GROUND - 26, s);
        at(c, 66, 0, 1, () => foes(CAST.foe, undefined, STEPPE)(c, t));
        shooter(c, ROLE.rifleman, -80, GROUND + 11, 0.7, t, { kneel: true, every: 3.7, shots: [0.5, 2.6] }, STEPPE);
      },
    }),
    side(1, 50, { live: (c, t) => foes(CAST.foe, undefined, STEPPE)(c, t + 3) }),
  ],
  back: (c, w, t) => {
    for (let i = 0; i < 3; i++) at(c, loop(t * 34 + i * w * 0.36, w + 90) - 45, 20 + i * 11 + Math.sin(t * 1.2 + i * 2) * 2.4, 0.62 - i * 0.1, () => biplane(c, t + i));
  },
  mid: (c, w, t) => {
    const speed = 66;
    stream(w, t, speed, ([[ROLE.trooper, "bay"], [ROLE.signalman, "chestnut"], [ROLE.trooper, "black"]] as const).map(([look, coat], i) => [i * 38, (x: number) => gallop(c, `halh${i}`, look, coat, x, 96 + (i % 2) * 1.6, 0.34, t * speed, i, { box: TALL, puff: `rgba(${STEPPE.puff},.8)`, pose: (own, q) => ({ arms: [[0.2, 0.86, 0.2], [-0.05, -0.36, 0.6]], shout: true, hold: [(hx, hy) => sabre(own, hx, hy, -1.2 + Math.sin(q) * 0.24), null] }) })] as const), 250, 50);
  },
};
function shotFire(c: Ctx, x: number, y: number, s: number) {
  if (s < 0 || s > 1.4) return;
  if (s < 0.12) { glow(c, x, y, 16, "rgba(255,220,130,.9)", "rgba(255,170,60,0)"); c.fillStyle = "#fff3c4"; star(c, x + 3, y, 8, 0, 0.36, 7); }
  c.fillStyle = `rgba(225,225,230,${0.55 * (1 - s / 1.4)})`;
  for (let i = 0; i < 4; i++) dot(c, x + 4 + s * (6 + i * 5), y - s * 5 - i, 2.4 + s * 5);
}

/** М.Жанчив: тасарсан утасны хоёр үзүүрийг амандаа зууж холбоо дамжуулна; дохио гүйж, анги давшина */
const janchiv: Scene = {
  pose: 3.1,
  ...land({ sky: ["#1d2550", "#7a5a8c", "#ffb070"], far: ["#4a4478", 62, 110], near: ["#37345c", 40, 76], stars: 36, ground: ["#3f3a4e", "#7a6456", "#4c3f42"], tuft: "#4a4038", deco: (c, w) => {
    telegraph(c, w / 2 - 92, 99, 64, "#5a4636");
    for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? "#5c5058" : "#6d5f62"; dot(c, rand(i) * w, 98 + rand(i + 4) * 20, 2 + rand(i + 8) * 4, 1.6 + rand(i + 8) * 1.8); }
  } }),
  acts: [
    main(190, {
      live: (c, t) => {
        const beat = loop(t * 0.5, 1);
        const lit = pulse(beat, 0.38, 0.78, 0.16);
        const [x, y, k] = [0, GROUND + 9, 0.86];
        // Од: баатрын гэрэл
        glow(c, 0, 24, 30 + Math.sin(t * 2) * 2, "rgba(255,226,140,.5)", "rgba(255,200,90,0)");
        c.fillStyle = "#ffd23f";
        star(c, 0, 24, 8.4);
        c.fillStyle = "rgba(255,248,210,.85)";
        star(c, 0, 24, 4.2);
        const p: Pose = { ...KNEELING, turn: 0.16, bow: 0.02, nod: 0.02, arms: [[-0.14, 0.12, 0.3, 0.5], [-0.14, 0.12, 0.3, 0.5]], lean: Math.sin(t * 1.3) * 0.012, blink: loop(t, 4) > 3.7 };
        if (lit) glow(c, x, y - 52, 40, `rgba(255,226,130,${0.5 * lit})`, "rgba(255,200,80,0)");
        person(c, ROLE.janchiv, x, y, k, p, SHADE.night);
        // Хоёр үзүүр хацрынх нь хажуугаар аманд нь нийлнэ
        const [l, r] = [grip(ROLE.janchiv, p, 0), grip(ROLE.janchiv, p, 1)];
        const mouth: [number, number] = [x + 1.4, y - 52.4];
        const ends = [[x + l[0] * k, y + l[1] * k], [x + r[0] * k, y + r[1] * k]] as const;
        wire(c, [-98, 45], ends[0], 14, "#15161c", 1.2, [clamp(beat / 0.4, -1, 1) < 1 ? beat / 0.4 : 2]);
        wire(c, ends[1], [98, GROUND + 14], 5, "#15161c", 1.2, [beat > 0.62 ? (beat - 0.62) / 0.36 : -1]);
        line(c, "#15161c", 1.1, ends[0], mouth);
        line(c, "#15161c", 1.1, ends[1], mouth);
        if (lit) { glow(c, ...mouth, 9 * lit, "rgba(255,240,170,.9)", "rgba(255,210,90,0)"); c.fillStyle = "#fffbe4"; star(c, ...mouth, 3.6 * lit, t * 6, 0.3, 6); }
        // Чагнуур, хонгио хажууд нь
        c.fillStyle = "#4a5434";
        c.fillRect(-34, GROUND + 1, 15, 10);
        c.fillStyle = "#6a7a48";
        c.fillRect(-34, GROUND - 1, 15, 3);
      },
    }),
  ],
  mid: (c, w, t) => {
    // Ард нь анги давшина: бараан дүрсүүд
    const speed = 13;
    stream(w, t, speed, [0, 1, 2, 3, 4, 5].map((i) => [i * 21, (x: number) => replay(c, `davsh${i % 2}`, x, 93 + (i % 2) * 2, 0.3, (t * speed) / (50 * 0.3) + i * 0.37, [-34, -124, 60, 6], (own, q) => person(own, i % 2 ? ROLE.rifleman : ROLE.trooper, 0, 0, 1, { turn: 0.86, walk: q, pace: 1.2, bow: 0.2, arms: [[-0.06, -0.5, 0.34], [-0.1, -0.2, 0.5]], hold: [(x0, y0) => { own.save(); own.translate(x0, y0); own.rotate(-0.3); rifle(own, "old"); own.restore(); }, fist] }, SHADE.night))] as const), 150, 30);
  },
};

const MARCH: Box = [-34, -106, 33, 8];
/** Баярын жагсаал: ёслолын алхаатай цэргүүд, ёслох дарга, хуягт машин */
const parade: Scene = {
  pose: 2.4,
  ...square({ sky: ["#1f6fd0", "#7cc0f2", "#fdf0d8"], snow: false }),
  acts: [
    side(2, 50, { live: (c, t) => crowd(c, t, [[CAST.childPink, -10, GROUND + 14, K, 0], [CAST.dad, 12, GROUND + 14, K, 0]], "wave") }),
    main(196, {
      live: (c, t) => {
        person(c, CAST.officer, -80, GROUND + 14, 0.78, { turn: 0.5, look: 0.2, arms: [null, SALUTE], open: "flat", blink: blink(t) }, SHADE.snow);
        person(c, CAST.soldierWoman, 82, GROUND + 14, 0.78, { turn: -0.5, look: -0.2, arms: [null, SALUTE], open: "flat", blink: blink(t, 2) }, SHADE.snow);
      },
    }),
    side(1, 50, { live: (c, t) => crowd(c, t + 1, [[CAST.childYellow, -10, GROUND + 14, K, 0], [CAST.mom, 12, GROUND + 14, K, 0]], "wave") }),
  ],
  mid: (c, w, t, { flag: image }) => {
    const ride = 20;
    stream(w, t, ride, [[0, (x: number) => at(c, x, 98, 0.42, () => carrier(c, t, (t * ride) / 0.42, 9))]], 190, 50);
    const speed = 21;
    const k = 0.6;
    stream(w, t, speed, Array.from({ length: 7 }, (_, i) => [i * 21, (x: number) => {
      const lead = i === 6;
      const look = lead ? CAST.guard : i % 2 ? CAST.soldierTan : CAST.soldier;
      replay(c, `alhaa${lead ? (image ? "t" : "?") : i % 2}`, x, 105, k, (t * speed) / (50.2 * k), lead ? [-46, -167, 34, 8] : MARCH, (own, q) => person(own, look, 0, 0, 1, { turn: 0.86, walk: q, pace: 1, march: true, ...(lead ? { arms: [[-0.05, -0.1, 0.5], [-0.05, 0.12, 0.5]], hold: [fist, (hx: number, hy: number) => { line(own, "#c9a25e", 2.4, [hx, hy + 30], [hx, hy - 76]); flag(own, image, hx, hy - 76, 62, q, -1); }] } : { look: 0.16 }) }, SHADE.snow));
    }] as const), 170, 40);
  },
};

/** НҮБ-ын энхийг сахиулагчид саванны тосгонд */
const peace: Scene = {
  pose: 2.6,
  ...land({ sky: ["#f0913c", "#ffc46a", "#fff0c4"], far: ["#c98f58", 26, 150], ground: ["#b98a48", "#e3b869", "#b98443"], tuft: "#a07a36", heaven: (c, w) => { glow(c, w * 0.74, 46, 46, "rgba(255,250,210,.95)", "rgba(255,230,150,0)"); c.fillStyle = "#fffbe0"; dot(c, w * 0.74, 46, 11); }, deco: (c, w) => {
    acacia(c, w / 2 - 96, 96, 62);
    acacia(c, w / 2 + 40, 95, 40);
    acacia(c, w / 2 + 118, 97, 56);
    // Сүрлэн дээвэртэй овоохойнууд
    for (const [x, s] of [[-52, 24], [-22, 19]] as const) {
      c.fillStyle = "#b5794a";
      c.fillRect(w / 2 + x - s * 0.36, 96 - s * 0.42, s * 0.72, s * 0.42);
      c.fillStyle = "#4a2e1c";
      c.fillRect(w / 2 + x - s * 0.08, 96 - s * 0.3, s * 0.16, s * 0.3);
      c.fillStyle = "#d9a850";
      poly(c, [[w / 2 + x - s * 0.54, 96 - s * 0.38], [w / 2 + x, 96 - s * 0.94], [w / 2 + x + s * 0.54, 96 - s * 0.38]]);
    }
  } }),
  acts: [
    side(1, 50, { live: (c, t) => crowd(c, t, [[ROLE.savannaMother, -10, GROUND + 6, K, 0.4], [ROLE.savannaKid, 13, GROUND + 9, K, 0.3]], "wave", SHADE.dry) }),
    main(184, {
      still: (c) => at(c, 62, GROUND - 1, 0.86, () => unTruck(c)),
      live: (c, t) => {
        const k = loop(t, 7);
        const give = pulse(k, 1.2, 5.2, 0.9);
        const y = GROUND + 8;
        // Цэрэг суугаад хүүхдэд ундаа өгнө
        const p: Pose = { ...KNEEL, turn: -0.8, bow: 0.1, squat: 0.47, feet: [[0, 0.26, 0], [0, -0.46, 0.1, 1.2]], arms: [[-0.05, -0.2 + give * 0.1, 0.5 + give * 0.34], [0, -0.6, 0.3]], smile: true, blink: blink(t) };
        const cup = (x: number, yy: number) => { c.fillStyle = "#3f9df0"; c.beginPath(); c.roundRect(x - 2.6, yy - 9, 5.2, 11, 1.6); c.fill(); c.fillStyle = "#ffffff"; c.fillRect(x - 2.6, yy - 5, 5.2, 2.6); };
        person(c, ROLE.peacekeeper, -2, y, 0.74, { ...p, hold: [cup, null] }, SHADE.dry);
        person(c, ROLE.savannaBoy, -36, y + 1, 0.74, { ...idle(t, 2), turn: 0.8, arms: [[-0.05, -0.1 + give * 0.1, 0.4 + give * 0.4], [-0.05, -0.1 + give * 0.1, 0.4 + give * 0.4]], open: true, smile: true, jump: (1 - give) * Math.abs(Math.sin(t * 5)) * 5 }, SHADE.dry);
        person(c, ROLE.savannaGirl, -58, y + 3, 0.74, { ...idle(t, 3), turn: 0.6, arms: cheering(t), open: true, smile: true, jump: Math.abs(Math.sin(t * 4.4)) * 8 }, SHADE.dry);
        stand(c, t, ROLE.peaceWoman, 30, y + 3, 5, { turn: -0.5, arms: [null, [0.4 + Math.sin(t * 6) * 0.17, 0.62, 0.18]], open: true, smile: true }, SHADE.dry, 0.74);
        person(c, ROLE.savannaKid, -80, y + 1, 0.74, { ...idle(t, 6), turn: 0.7, arms: [null, [0.3, 0.7 + Math.sin(t * 6) * 0.06, 0.2]], open: true, smile: true }, SHADE.dry);
      },
    }),
  ],
  back: (c, w, t) => {
    for (let i = 0; i < 2; i++) at(c, loop(t * 14 + i * w * 0.5, w + 40) - 20, 26 + i * 9 + Math.sin(t * 1.4 + i * 2) * 4, 0.36, () => drawDove(c, t + i * 0.3));
  },
};
/** Саванны хавтгай титэмтэй акац */
function acacia(c: Ctx, x: number, y: number, h: number) {
  line(c, "#6b4a30", h * 0.06, [x, y], [x + h * 0.04, y - h * 0.5]);
  for (const [dx, k] of [[-0.3, 0.74], [0.32, 0.78], [0.02, 0.86]]) line(c, "#6b4a30", h * 0.03, [x + h * 0.04, y - h * 0.46], [x + dx * h, y - k * h]);
  for (const [color, dy] of [["#5f7a34", 0.02], ["#84a044", 0]] as const) {
    c.fillStyle = color;
    for (const [dx, k, rx] of [[-0.3, 0.78, 0.34], [0.34, 0.82, 0.34], [0.02, 0.92, 0.42]]) dot(c, x + dx * h, y - (k - dy) * h, rx * h, h * 0.09);
  }
}
/** Цагаан ачааны машин, «UN» бичигтэй: (0, 0) — голынх нь доорх газар */
function unTruck(c: Ctx) {
  c.fillStyle = SHADE.dry;
  dot(c, 0, 1, 44, 4);
  c.fillStyle = "#f4f6f8";
  c.beginPath();
  c.roundRect(-38, -48, 50, 38, 3);
  c.fill();
  c.fillStyle = "#dfe5ea";
  for (let x = -34; x < 10; x += 9) c.fillRect(x, -48, 1.2, 38);
  c.fillStyle = "#4b8fdc";
  c.font = "900 17px Arial, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.fillText("UN", -13, -23);
  c.fillStyle = "#ffffff";
  shape(c, "M14 -12 L14 -38 L28 -38 L37 -25 L41 -23 L41 -12 Z");
  c.fillStyle = "#5f7f98";
  shape(c, "M18 -35 L27 -35 L33.6 -25 L18 -25 Z");
  c.fillStyle = "#8b98a4";
  c.fillRect(-39, -12, 81, 4);
  for (const x of [-26, -10, 29]) {
    c.fillStyle = "#23262b";
    dot(c, x, -7, 7.4);
    c.fillStyle = "#c9d1d8";
    dot(c, x, -7, 3.2);
  }
}

export const LIBERTY = { council, proclaim, enthrone, khovd, treaty, enter, plebiscite, nations, fireworks, oath, khiagta, wires, khalkhin, janchiv, parade, peace } satisfies Record<string, Scene>;
