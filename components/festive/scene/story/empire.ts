import { drawCamel, drawHorse, HORSES, STRIDE } from "@/components/festive/scene/animals";
import { arrow, warBow } from "@/components/festive/scene/battle";
import { CAST } from "@/components/festive/scene/cast";
import { blink, carry, cheering, fist, gallop, idle, mirror, play, toward, walking } from "@/components/festive/scene/moves";
import { at, clamp, dot, during, ease, fade, glow, line, loop, mix, poly, pulse, rand, shape, star, tone, type Ctx, type Pt } from "@/components/festive/scene/pen";
import { grip, type Look, type Pose } from "@/components/festive/scene/people";
import { banner, ger, pine, rays, smoke, twinkle } from "@/components/festive/scene/props";
import { GROUND, K, person, stream, type Scene } from "@/components/festive/scene/scene";
import { silk } from "@/components/festive/scene/winter";
import { ROLE } from "@/components/festive/scene/story/cast";
import { autumn, chest, crowd, embers, gerInside, horseman, KNEELING, land, main, moon, night, SHADE, script, side, summer, sunset, throne, winter } from "@/components/festive/scene/story/kit";

// Түүхийн бүлгүүд: Их Монгол Улс (XII–XIV зуун).

/** Урсгал гол: y — голын дунд, өргөн нь хоёр тийшээ */
function river(c: Ctx, w: number, y: number, thick: number, light: string, dark: string) {
  c.fillStyle = fade(c, 0, y - thick, 0, y + thick, light, dark);
  c.beginPath();
  c.moveTo(0, y - thick * 0.6);
  c.bezierCurveTo(w * 0.24, y - thick * 1.8, w * 0.42, y + thick * 0.3, w * 0.6, y - thick * 0.6);
  c.bezierCurveTo(w * 0.78, y - thick * 1.4, w * 0.9, y - thick * 0.2, w, y - thick);
  c.lineTo(w, y + thick * 0.6);
  c.bezierCurveTo(w * 0.9, y + thick * 1.2, w * 0.78, y + thick * 0.1, w * 0.6, y + thick);
  c.bezierCurveTo(w * 0.42, y + thick * 1.7, w * 0.24, y - thick * 0.2, 0, y + thick * 0.8);
  c.fill();
}

/** Дэлүүн болдог: Ононы эрэг дээрх гэр, өлгийтэй хүү, тэнгэрт гялалзах од */
const birth: Scene = {
  pose: 3,
  ...night({
    sky: ["#0a1238", "#27387c", "#8a6f9e"], stars: 60,
    far: ["#2b3a72", 50, 130],
    near: ["#1d2a55", 30, 90],
    heaven: (c, w) => moon(c, w * 0.18, 26, 7, 0.6),
    deco: (c, w) => {
      river(c, w, 95, 3.4, "#7fa6dc", "#3f62a6");
      for (let i = 0, x = 6; x < w; i++, x += 17 + rand(i) * 15) if (Math.abs(x - w / 2) > 60) pine(c, x, 93 + rand(i + 3) * 2, 20 + rand(i + 1) * 18, i, false);
    },
  }),
  acts: [
    main(186, {
      still: (c) => {
        ger(c, -52, GROUND + 2, 82, false);
        c.save();
        c.translate(-52, GROUND + 4);
        c.scale(1, 0.4);
        glow(c, 0, 0, 40, "rgba(255,205,110,.5)", "rgba(255,205,110,0)");
        c.restore();
      },
      live: (c, t) => {
        smoke(c, -52, 52, 50, t);
        banner(c, -4, GROUND + 2, 58, t);
        // Өлгийтэй хүүгээ тэвэрсэн эх, дэргэд нь эцэг
        const rock = Math.sin(t * 1.4);
        let baby: Pt = [0, 0];
        const mother: Pose = { ...idle(t, 1), turn: 0.28, nod: 0.2, tilt: 0.06, lean: rock * 0.03, arms: [[-0.16, -0.3, 0.4], [-0.2, -0.42, 0.42]], smile: true };
        person(c, ROLE.khatun, 26, GROUND + 9, 0.76, carry(ROLE.khatun, mother, (x, y) => {
          baby = [x, y - 6];
          c.save();
          c.translate(...baby);
          c.rotate(0.3 + rock * 0.03);
          c.scale(1.24, 1.24);
          c.fillStyle = "#d8a03a";
          c.beginPath();
          c.roundRect(-12, -5.6, 26, 11.4, 5.6);
          c.fill();
          line(c, "#b3262e", 1.6, [1, -5.2], [3, 5.6]);
          line(c, "#b3262e", 1.6, [7, -5.2], [9, 5.6]);
          c.restore();
        }), SHADE.night);
        // Хүүгийн нүүр гарын дээгүүр харагдана
        at(c, 26, GROUND + 9, 0.76, () => {
          c.translate(baby[0], baby[1]);
          c.rotate(0.3 + rock * 0.03);
          c.scale(1.24, 1.24);
          c.fillStyle = "#fff4e2";
          dot(c, -8.4, -1, 6);
          c.fillStyle = "#f4cba9";
          dot(c, -8.2, -0.6, 4.3);
          c.strokeStyle = "#5a3a30";
          c.lineWidth = 0.6;
          c.beginPath();
          for (const ex of [-10, -6.6]) {
            c.moveTo(ex - 0.9, -0.9);
            c.quadraticCurveTo(ex, 0.3, ex + 0.9, -0.9);
          }
          c.stroke();
          c.fillStyle = "rgba(230,110,100,.5)";
          dot(c, -10.8, 0.9, 0.9, 0.6);
          dot(c, -5.6, 0.9, 0.9, 0.6);
          c.fillStyle = "#2a1f1e";
          dot(c, -8.2, -4.6, 1.9, 0.9);
        });
        person(c, ROLE.khanYoung, 54, GROUND + 7, 0.76, { ...idle(t, 2), turn: -0.5, nod: 0.18, smile: true, arms: [[-0.05, -0.5, 0.5], [0.12, -0.9, 0.16]] }, SHADE.night);
        // Од гялалзана
        const lit = 0.75 + 0.25 * Math.sin(t * 2.2);
        glow(c, 40, 16, 26 * lit, "rgba(255,240,180,.55)", "rgba(255,230,150,0)");
        rays(c, 40, 16, 20, 8, "255,240,180", t * 0.2);
        c.fillStyle = "#fffbe4";
        twinkle(c, 40, 16, 9, lit);
        // Галын оч
        embers(c, -52, 54, t, 5, 8, 22);
      },
    }),
    side(1, 50, { live: (c, t) => at(c, 0, GROUND + 4, 0.7, () => { c.fillStyle = SHADE.night; dot(c, 0, 1, 44, 5); drawHorse(c, HORSES.grey, { phase: t * 0.05, kind: "stand" }); }) }),
  ],
};

/** Их хуралдай: Есөн хөлт цагаан тугийн өмнө Тэмүүжинийг хаан өргөмжилнө */
const kuraltai: Scene = {
  pose: 2.6,
  ...summer({ sky: ["#1b62c0", "#6db4f0", "#fff0c8"], near: ["#6a9a5e", 20, 110], deco: (c, w) => { for (const [dx, s] of [[-118, 44], [-84, 34], [88, 36], [122, 46]] as const) ger(c, w / 2 + dx, 95, s, false); } }),
  acts: [
    side(2, 52, { live: (c, t) => crowd(c, t + 0.6, [[ROLE.nobleGreen, -12, GROUND + 8, K, 0.6], [CAST.warrior, 12, GROUND + 5, K, 0.5]], "cheer") }),
    main(190, {
      still: (c) => throne(c, 0, GROUND - 1, 0.96, "#2f6fc4"),
      live: (c, t) => {
        for (let i = 0; i < 9; i++) if (i !== 4) banner(c, (i - 4) * 15.4, GROUND - 5 - Math.abs(i - 4) * 0.4, 72 - Math.abs(i - 4) * 4, t + i * 0.4);
        const joy = pulse(loop(t, 8), 2.2, 6.4, 0.7);
        person(c, ROLE.khan, 0, GROUND - 3, 0.7, { seat: 34, turn: 0, nod: 0.04 * joy, blink: blink(t, 1), smile: joy > 0.5, arms: [[mix(0.12, 0.36, joy), mix(-0.6, -0.12, joy), mix(0.36, 0.6, joy)], [mix(0.12, 0.36, joy), mix(-0.6, -0.12, joy), mix(0.36, 0.6, joy)]], open: "flat", feet: [[0.06, 0.32, 0], [0.06, 0.32, 0]] }, "rgba(0,0,0,0)");
        for (const [look, x, s, i] of [[ROLE.nobleBlue, -38, 1, 0], [ROLE.noblePurple, 38, -1, 1]] as const) {
          const low = pulse(loop(t + i * 1.6, 8), 0.6, 4.6, 1);
          const p: Pose = { ...KNEELING, bow: 0.06 + low * 0.45, nod: low * 0.14, arms: [[-0.06, 0.16 - low * 0.2, 0.74], [-0.06, 0.16 - low * 0.2, 0.74]], open: "flat" };
          at(c, x, GROUND + 10, 0.68, () => {
            person(c, look, 0, 0, 1, p, SHADE.grass);
            const [hx, hy] = grip(look, p, 0);
            silk(c, hx - 1, hy + 1, t + i);
          }, s < 0);
        }
        crowd(c, t, [[CAST.warrior, -72, GROUND + 5, K, 0.6], [ROLE.nobleGreen, 72, GROUND + 5, K, -0.6]], "cheer");
      },
    }),
    side(1, 52, { live: (c, t) => crowd(c, t, [[CAST.warrior, -12, GROUND + 5, K, -0.5], [ROLE.judge, 12, GROUND + 8, K, -0.6]], "cheer") }),
  ],
  back: (c, w, t) => rays(c, w / 2, 40, 120, 22, "255,236,170", t * 0.06),
};

const TROOP: readonly (readonly [Look, keyof typeof HORSES])[] = [[CAST.general, "dun"], [CAST.warrior, "bay"], [CAST.warrior, "grey"], [CAST.warrior, "black"], [CAST.warrior, "chestnut"]];
/** Аравт, зуут, мянгат, түмт: морьтнууд эгнээ эгнээгээр нэмэгдэнэ; дээр нь тоо нь асна */
const ranks: Scene = {
  pose: 9,
  ...land({ sky: ["#1d3f86", "#7a94c8", "#ffcf8a"], far: ["#6d7fae", 44, 140, "#e9ddd0"], near: ["#8a7a5c", 20, 100], ground: ["#8a7a3c", "#d6b356", "#a5833a"], tuft: "#8f7a2e" }),
  acts: [
    main(196, {
      live: (c, t) => {
        const stage = loop(t, 13);
        // Хойд эгнээнүүд: бүр цааш, бүр олон
        for (let row = 3; row >= 0; row--) {
          const born = clamp((stage - row * 2.2) / 1.1) * (1 - clamp((stage - 12.3) / 0.7));
          if (!born) continue;
          const k = [0.56, 0.34, 0.22, 0.14][row];
          const y = [GROUND + 10, 99, 95.4, 92.8][row];
          const n = [4, 7, 12, 20][row];
          const gap = 196 / n;
          c.globalAlpha = born;
          for (let i = 0; i < n; i++) {
            const [look, coat] = TROOP[row ? (i * 3 + row) % 5 : i];
            const x = -98 + gap * (i + 0.5) - (1 - ease(born)) * 24;
            gallop(c, `tum${row}${row ? (i * 3 + row) % 5 : i}`, look, coat, x - 4 * k * 10, y + (row ? (i % 2) * 1.4 : (i % 2) * 5), k, t * 60 * k + i * 11, i, { puff: "rgba(214,190,140,.5)", pose: row ? () => ({}) : (own, q) => i === 3 ? { arms: [[-0.05, -0.36, 0.6], [0.12, 0.02, 0.62]], hold: [null, (x0, y0) => { line(own, "#8a5a34", 2.6, [x0 - 2, y0 + 38], [x0 + 1, y0 - 4]); banner(own, x0 + 1, y0 - 2, 52, q / 2.2); }] } : { arms: [[-0.05, -0.36, 0.6], [-0.05, -0.36, 0.6]] }, box: row ? undefined : [-82, -188, 76, 8] });
          }
          c.globalAlpha = 1;
        }
        // 10 · 100 · 1000 · 10 000
        ["10", "100", "1000", "10 000"].forEach((label, i) => {
          const lit = clamp((stage - i * 2.2 - 0.3) / 0.6) * (1 - clamp((stage - 12.3) / 0.7));
          if (!lit) return;
          const now = pulse(stage, i * 2.2 + 0.3, i === 3 ? 12.3 : i * 2.2 + 2.6, 0.4);
          c.save();
          c.translate([-72, -34, 10, 62][i], 27);
          c.globalAlpha = lit * (0.72 + now * 0.28);
          const s = 1 + now * 0.14;
          c.scale(s, s);
          c.font = "800 13px Georgia, serif";
          c.textAlign = "center";
          c.textBaseline = "alphabetic";
          c.lineWidth = 3;
          c.lineJoin = "round";
          c.strokeStyle = "rgba(60,30,10,.55)";
          c.strokeText(label, 0, 0);
          c.fillStyle = "#ffe08a";
          c.fillText(label, 0, 0);
          c.restore();
        });
      },
    }),
  ],
};

/** Уйгаржин бичиг: Тататунга үсэг бичиж, хаан ажиглана; мөрүүд гэрэлтэнэ */
const scribeAct = (c: Ctx, t: number) => {
  const k = loop(t, 12);
  const wrote = clamp(k / 9);
  // Дэлгэсэн том цаас
  c.fillStyle = "rgba(60,20,10,.3)";
  c.fillRect(-27, 25, 58, 55);
  c.fillStyle = fade(c, -28, 0, 28, 0, "#fff6da", "#f3e2b4");
  c.fillRect(-29, 23, 58, 55);
  for (const y of [22, 78]) line(c, "#8a4a24", 3, [-32, y], [32, y]);
  const out = 1 - clamp((k - 11.2) / 0.8);
  c.globalAlpha = out;
  for (let i = 0; i < 6; i++) {
    const own = clamp(wrote * 6 - i);
    if (!own) continue;
    const x = -21.5 + i * 8.6;
    const fresh = own < 1;
    if (fresh || wrote >= 1) glow(c, x, 29 + own * 40, 11, "rgba(255,206,90,.55)", "rgba(255,206,90,0)");
    script(c, x, 28, 45, wrote >= 1 ? "#a8501c" : "#3a2418", i + 2, 1.24, own);
  }
  c.globalAlpha = 1;
  // Бичээч бийрээ хөдөлгөнө
  const now = Math.min(5, Math.floor(wrote * 6));
  const q = wrote >= 1 ? 1 : wrote * 6 - now;
  const [x, y] = [-52, GROUND + 9];
  const tip: Pt = [mix(-26, -21.5 + now * 8.6, wrote < 1 ? 1 : 0.2), 30 + q * 42];
  person(c, ROLE.scribe, x, y, 0.78, { ...idle(t, 1), turn: 0.78, look: 0.06, bow: 0.12, nod: 0.05, arms: [null, [0.1, -0.6, 0.3]], grab: [toward(x, y, 0.78, Math.min(tip[0] - 5, -8), tip[1] + 3, 5), null], touch: 1, hold: [(hx, hy) => { line(c, "#a8703f", 1.6, [hx - 3, hy - 9], [hx + 5, hy + 2]); line(c, "#26180f", 2.6, [hx + 5, hy + 2], [hx + 7.6, hy + 5]); }, null] }, SHADE.floor);
};
const writing: Scene = {
  pose: 7,
  ...gerInside(false, (c, w) => { chest(c, w / 2 - 96, 96, 38); chest(c, w / 2 + 104, 96, 38); }),
  acts: [
    main(180, {
      live: (c, t) => {
        scribeAct(c, t);
        person(c, ROLE.khan, 52, GROUND + 9, 0.8, { ...idle(t, 2), turn: -0.6, nod: 0.04 + Math.max(0, Math.sin(t * 0.8)) * 0.08, arms: [[-0.05, -0.36, 0.44], [0.12, -0.9, 0.14]], smile: loop(t, 12) > 9 }, SHADE.floor);
        // Суралцаж буй хүү
        person(c, CAST.boy, 78, GROUND + 14, 0.78, { ...idle(t, 4), turn: -0.7, look: 0.05, nod: -0.06, smile: true, arms: [[-0.1, -0.44, 0.46], [-0.1, -0.44, 0.46]] }, SHADE.floor);
      },
    }),
  ],
};

/** Өртөө: элч давхин ирж, бэлэн морь руу шилжээд цааш давхина; алтан гэрэгэ нь гялалзана */
const relay: Scene = {
  pose: 1.4,
  ...land({ sky: ["#2a64b8", "#93c4ee", "#fff0cc"], clouds: ["#ffffff", "#dfe8f4"], far: ["#8aa0c0", 40, 140, "#f8f4ea"], near: ["#8a9a5e", 20, 100], ground: ["#8a9a4a", "#ccc468", "#94903f"], tuft: "#7f8a3a", deco: (c, w) => { ger(c, w / 2 + 78, 97, 58, false); } }),
  acts: [
    main(196, {
      still: (c) => {
        // Уяа: хоёр шон, олс
        for (const x of [16, 56]) line(c, "#7a5230", 2.6, [x, GROUND + 2], [x, GROUND - 40]);
        line(c, "#e8d3a0", 1.2, [16, GROUND - 39], [36, GROUND - 36], [56, GROUND - 39]);
      },
      live: (c, t) => {
        const k = loop(t, 8);
        const y = GROUND + 8;
        banner(c, 90, GROUND - 1, 52, t);
        // Өртөөчин: бэлэн морио хөтөлж угтана
        const leaving = k > 4.3;
        if (!leaving) at(c, 40, y - 4, 0.62, () => { c.fillStyle = SHADE.grass; dot(c, 0, 1, 46, 5); drawHorse(c, HORSES.chestnut, { phase: t * 0.05, kind: "stand" }); });
        const greet = pulse(k, 0.6, 4.4, 0.6);
        // Ирсэн морь: давхин ирээд зогсоно
        const come = 1 - (1 - clamp(k / 2)) ** 2;
        const x1 = mix(-150, -28, come);
        const coat1 = "bay";
        if (k < 2.3) gallop(c, "ulaa1", CAST.fighterBlue, coat1, x1, y, 0.62, x1 + 160, 0, { pose: () => ({ bow: 0.24 }) });
        else {
          // Морь нь амарч, өртөөчин хөтөлж холдоно
          const off = clamp((k - 4.6) / 3.2);
          at(c, -28 - off * 90, y, 0.62, () => { c.fillStyle = SHADE.grass; dot(c, 0, 1, 46, 5); drawHorse(c, HORSES[coat1], { phase: (off * 90) / (STRIDE.walk * 0.62), kind: off ? "walk" : "stand" }); }, off > 0);
        }
        // Элч газраар гүйж нөгөө морьдоо мордоно
        if (k >= 2.3 && k < 4) {
          const go = clamp((k - 2.6) / 1.1);
          const x = mix(-14, 28, ease(go));
          const p: Pose = go > 0 && go < 1 ? { ...walking(CAST.fighterBlue, 0.62, x, 0, 1.45), bow: 0.14 } : { ...idle(t), turn: 0.84 };
          person(c, CAST.fighterBlue, x, y + 3, 0.62, { ...p, arms: [[0.1, 0.5, 0.5], null], hold: [paiza(c, t), null] }, SHADE.grass);
        }
        if (k >= 4 && k < 4.5) at(c, 40, y - 4, 0.62, () => {
          horseOf(c, CAST.fighterBlue, "chestnut", 0, "stand");
        });
        if (k >= 4.5) {
          const q = clamp((k - 4.5) / 3.2);
          const x = 40 + q * q * 230;
          if (x < 190) gallop(c, "ulaa2", CAST.fighterBlue, "chestnut", x, y - 4 + q * 4, 0.62, x, 0, { pose: () => ({ bow: 0.24 }) });
        }
        // Угтах өртөөчин
        person(c, ROLE.judge, 74, y + 2, 0.7, { ...idle(t, 3), turn: -0.6, arms: [[0.24, mix(-0.9, 0.5, greet), mix(0.2, 0.4, greet)], null], open: true, smile: greet > 0.5 }, SHADE.grass);
      },
    }),
  ],
};
const paiza = (c: Ctx, t: number) => (x: number, y: number) => {
  glow(c, x, y - 7, 13, "rgba(255,226,120,.7)", "rgba(255,210,90,0)");
  c.fillStyle = "#f2b93c";
  c.beginPath();
  c.roundRect(x - 3.2, y - 15, 6.4, 15, 3);
  c.fill();
  script(c, x, y - 12, 10, "#8a4a14", 3, 0.6);
  c.fillStyle = "#fffbe0";
  twinkle(c, x + 2.4, y - 14, 4, 0.5 + 0.5 * Math.sin(t * 7));
};
function horseOf(c: Ctx, look: Look, coat: keyof typeof HORSES, go: number, kind: "stand" | "walk") {
  at(c, 0, 0, 1, () => horseman(c, look, coat, 0, 0, 1, go, { kind }));
}

/** Торгоны зам: нар жаргахад тэмээн жин аажуухан аялна */
const caravan: Scene = {
  pose: 3,
  ...sunset({ near: ["#5a3f58", 20, 120], ground: ["#8a5a48", "#d09a5a", "#8f5f42"], tuft: "#8a5a38", heaven: (c, w) => { glow(c, w * 0.5, 50, 84, "rgba(255,226,140,.95)", "rgba(255,170,80,0)"); c.fillStyle = "#fff0b4"; dot(c, w * 0.5, 50, 25); } }),
  acts: [],
  mid: (c, w, t) => {
    const speed = 9;
    const k = 0.58;
    stream(w, t, speed, [0, 1, 2, 3, 4].map((i) => [(4 - i) * 66, (x: number) => {
      const [y, go] = [GROUND + 6 + (i % 2) * 2, (t * speed) / (STRIDE.walk * k) + i * 0.3];
      c.fillStyle = SHADE.dry;
      dot(c, x, y + 1, 32, 3.6);
      at(c, x, y, k, () => drawCamel(c, { phase: go, kind: "walk" }, ["#b98650", "#a87444", "#c9965e"][i % 3], () => i === 0 || i === 3 ? camelRider(c, i ? ROLE.whiteElder : CAST.fighterRed, t, i) : pack(c, i)));
      // Бурантаг
      if (i) line(c, "#e8d3a0", 0.8, [x + 50, y - 60], [x + 56, y - 50 + Math.sin(t * 2 + i) * 0.8], [x + 62, y - 55]);
    }] as const), 330, 70);
  },
  front: (c, w, t) => {
    c.fillStyle = "rgba(255,226,170,.5)";
    for (let i = 0; i < Math.round(w / 26); i++) {
      const q = loop(t / (6 + rand(i) * 4) + rand(i + 3), 1);
      dot(c, loop(rand(i + 7) * w + q * 90, w), 92 + rand(i + 5) * 24 - Math.sin(q * 5) * 4, 0.6 + rand(i) * 0.5);
    }
  },
};
function camelRider(c: Ctx, look: Look, t: number, i: number) {
  c.fillStyle = "#b3303a";
  shape(c, "M-13 -2 Q0 -8 12 -2 L14 26 Q0 32 -15 26 Z");
  line(c, "#ffd34d", 1.2, [-14, 22], [13, 22]);
  person(c, look, 0, 0, 1, { ride: true, turn: 0.84, arms: [[-0.05, -0.4, 0.5], [-0.05, -0.4, 0.5]], hold: [fist, fist], nod: Math.sin(t * 1.4 + i) * 0.03, blink: blink(t, i) });
}
function pack(c: Ctx, i: number) {
  for (const [x, y, w, h, color] of [[-17, -8, 21, 32, "#3f7fae"], [-3, -14, 19, 20, "#d8a23a"], [-4, 4, 22, 24, "#a8344a"]] as const) {
    const own = i % 2 ? color : tone(color, -0.14);
    c.fillStyle = fade(c, x, 0, x + w, 0, tone(own, 0.14), own, tone(own, -0.26));
    c.beginPath();
    c.roundRect(x, y, w, h, 5);
    c.fill();
    line(c, "#f0dfb4", 0.9, [x, y + h * 0.32], [x + w, y + h * 0.32]);
    line(c, "#f0dfb4", 0.9, [x + w / 2, y], [x + w / 2, y + h]);
  }
}

/** Цонжин болдог: мөнгөлөг морьт хөшөө, өвлийн өглөө зочид ирнэ */
const monument: Scene = {
  pose: 3.4,
  ...winter({ sky: ["#2a6fd0", "#8fc2f2", "#fff0d4"], clouds: ["#ffffff", "#dce8f6"], near: ["#a9bfe2", 18, 100, "#ffffff"] }),
  acts: [
    side(1, 52, { live: (c, t) => crowd(c, t, [[CAST.manWinter, -11, GROUND + 9, K, 0.6], [CAST.kidWinter, 13, GROUND + 11, K, 0.5]], "wave", SHADE.snow) }),
    main(178, {
      still: (c) => {
        // Хоёр давхар тойрог барилга
        c.fillStyle = SHADE.snow;
        dot(c, 0, 97, 66, 5);
        c.fillStyle = fade(c, -56, 0, 56, 0, "#fdfcf8", "#eae4d8", "#bdb4a8");
        c.fillRect(-52, 74, 104, 22);
        c.fillStyle = "#8aa8c8";
        for (let i = 0; i < 13; i++) c.fillRect(-48 + i * 7.6, 78, 4, 14);
        c.fillStyle = "#f7f4ec";
        c.fillRect(-55, 71, 110, 4);
        c.fillRect(-55, 94, 110, 3);
        c.fillStyle = "#ffffff";
        c.fillRect(-55, 69.6, 110, 2);
        // Гялалзсан морьт хөшөө
        const steel = { body: "#c9d2dd", dark: "#7f8c9e", light: "#ffffff", legs: "#b4bfcd", hoof: "#8a96a8", mane: "#97a4b6", saddle: "#a9b5c5", cloth: "#b9c4d2", rein: "#6f7c8e" };
        const look: Look = { build: "man", wear: "deel", skin: "#cdd6e0", hand: "#cdd6e0", main: "#c3ccd8", dark: "#808da0", trim: "#eef2f7", sash: "#a4b0c1", fur: "#b2bdcc", furDark: "#8a97a9", hat: { kind: "dome", color: "#aab6c6", trim: "#eef2f7" }, beard: "#9aa7b8" };
        at(c, -4, 71, 0.52, () => drawHorse(c, steel, { phase: 0.1, kind: "stand" }, () => person(c, look, 0, 0, 1, { ride: true, turn: 0.8, arms: [[0.02, -0.34, 0.56], [-0.05, -0.4, 0.5]], hold: [(x, y) => { line(c, "#f2b93c", 3.4, [x - 9, y + 1], [x + 12, y - 1]); }, null] })));
      },
      live: (c, t) => {
        // Нарны туяа хөшөөгөөр гүйнэ
        const q = loop(t / 5, 1);
        c.fillStyle = "#ffffff";
        twinkle(c, 3 + q * 4, 8 + q * 40, 6, Math.sin(q * Math.PI));
        twinkle(c, 30, 34, 4, Math.max(0, Math.sin(t * 1.7)));
        const y = GROUND + 10;
        // Гэр бүл, зураг авах залуу
        person(c, CAST.womanWinter, -62, y, K, { ...idle(t, 1), turn: 0.7, look: 0.05, nod: -0.12, arms: [null, [0.1, 0.1, 0.5]], open: "flat", smile: true }, SHADE.snow);
        person(c, CAST.girlWinter, -40, y + 2, K, { ...idle(t, 2), turn: 0.5, nod: -0.2, arms: cheering(t), open: true, smile: true, jump: Math.abs(Math.sin(t * 4)) * 6 }, SHADE.snow);
        person(c, CAST.grandpaWinter, 46, y, K, { ...idle(t, 3), turn: -0.6, nod: -0.1, pray: Math.sin(t * 0.7) > 0, smile: true }, SHADE.snow);
        const snap = loop(t, 5) < 0.14;
        person(c, CAST.boyWinter, 70, y + 3, K, { ...idle(t, 4), turn: -0.75, arms: [[-0.12, 0.06, 0.5], [-0.12, 0.06, 0.5]], hold: [fist, (x, yy) => { c.fillStyle = "#26304a"; c.beginPath(); c.roundRect(x - 6, yy - 6, 5, 8, 1); c.fill(); if (snap) { glow(c, x - 7, yy - 4, 16, "rgba(255,255,255,.95)", "rgba(255,255,255,0)"); } }] }, SHADE.snow);
      },
    }),
    side(2, 52, { live: (c, t) => crowd(c, t + 1, [[CAST.grandmaWinter, 0, GROUND + 9, K, -0.6]], "listen", SHADE.snow) }),
  ],
  back: (c, w, t) => rays(c, w / 2, 30, 100, 18, "255,250,225", t * 0.05),
};

/** Их засаг: Шихихутуг хөх дэвтэртээ бичиж, маргалдсан хоёр гар барин эвлэрнэ */
const law: Scene = {
  pose: 6.2,
  ...gerInside(false, (c, w) => { chest(c, w / 2 - 98, 96, 38); chest(c, w / 2 + 100, 96, 38); }),
  acts: [
    main(184, {
      still: (c) => throne(c, 0, GROUND - 6, 0.86, "#2a5fae"),
      live: (c, t) => {
        const k = loop(t, 10);
        // Маргаан → заргачийн үг → эвлэрэл
        const talk = pulse(k, 0.2, 3.4, 0.4);
        const rule = pulse(k, 2.8, 5.4, 0.5);
        const peace = pulse(k, 5, 9.4, 0.8);
        const blue = (x: number, y: number) => {
          at(c, x, y - 3, 1, () => {
            c.fillStyle = "#1f3f7c";
            c.fillRect(-13, -8, 26, 16);
            c.fillStyle = "#fff8e6";
            c.fillRect(-12, -7, 11.6, 14);
            c.fillRect(0.4, -7, 11.6, 14);
            for (let i = 0; i < 3; i++) { script(c, -9.4 + i * 3.6, -5.4, 11, "#6b4a2e", i, 0.5); script(c, 3 + i * 3.6, -5.4, 11, "#6b4a2e", i + 4, 0.5); }
          });
          if (rule > 0.1) glow(c, x, y - 4, 22 * rule, "rgba(255,226,130,.5)", "rgba(255,210,90,0)");
        };
        const judge: Pose = { ...idle(t, 1), seat: 33, turn: 0, nod: 0.12 - rule * 0.12, arms: [[-0.1, -0.36, 0.5], [mix(-0.1, 0.1, rule), mix(-0.36, 0.44, rule), mix(0.5, 0.44, rule)]], shout: rule > 0.5 && Math.sin(t * 7) > 0, feet: [[0.05, 0.3, 0], [0.05, 0.3, 0]], open: "flat" };
        person(c, ROLE.judge, 0, GROUND - 8, 0.68, { ...judge, hold: [(x, y) => blue(x + 5, y), null] }, "rgba(0,0,0,0)");
        const y = GROUND + 11;
        // Гар барих цэг
        const meet: Pt = [0, y - 40];
        for (const [look, s, i] of [[CAST.fighterGreen, 1, 0], [CAST.fighterRed, -1, 1]] as const) {
          const px = s * -mix(38, 23, peace);
          const wag = Math.sin(t * 6 + i * 2) * talk;
          const p: Pose = { ...idle(t, i + 3), turn: 0.8, bow: peace * 0.08, smile: peace > 0.5, shout: talk > 0.5 && Math.sin(t * 8 + i * 3) > 0, arms: [[0.05, -0.8 + talk * 0.7 + wag * 0.16, 0.2 + talk * 0.5], null] };
          at(c, px, y, 0.74, () => {
            const goal: readonly [number, number, number] = [(meet[0] - px * 1) / 0.74 * (s < 0 ? -1 : 1), (meet[1] - y) / 0.74, 4];
            person(c, { ...look, strap: undefined }, 0, 0, 1, { ...p, grab: [goal, null], touch: peace, hold: peace > 0.6 ? [fist, null] : undefined }, SHADE.floor);
          }, s < 0);
        }
        // Бичээч хажууд нь
        person(c, ROLE.scribe, 72, GROUND + 8, 0.74, { ...idle(t, 6), turn: -0.6, nod: 0.2, arms: [[-0.12, -0.36, 0.46], [-0.1, -0.3 + Math.sin(t * 7) * 0.02, 0.5]], hold: [(x0, y0) => { c.fillStyle = "#fff8e6"; c.fillRect(x0 - 6, y0 - 10, 11, 14); script(c, x0 - 2.4, y0 - 8, 10, "#6b4a2e", 2, 0.5); script(c, x0 + 1.6, y0 - 8, 10, "#6b4a2e", 6, 0.5); }, (x0, y0) => line(c, "#26180f", 1.4, [x0 + 2, y0 - 6], [x0 - 4, y0 + 2])] }, SHADE.floor);
        person(c, CAST.warrior, -72, GROUND + 6, 0.74, { ...idle(t, 7), turn: 0.5, arms: [null, [0.16, -0.3, 0.4, 0.4]], hold: [null, (x0, y0) => { line(c, "#7a4e2c", 2.4, [x0, y0 + 34], [x0, y0 - 52]); c.fillStyle = "#d5dbe6"; poly(c, [[x0 - 2.6, y0 - 51], [x0, y0 - 64], [x0 + 2.6, y0 - 51]]); }] }, SHADE.floor);
      },
    }),
  ],
};

/** 1216 он: хаан ахмадуудад алт бэлэглэнэ */
const gold: Scene = {
  pose: 3.2,
  ...winter({ sky: ["#2f63b8", "#8fb8ea", "#ffdca8"], deco: (c, w) => { ger(c, w / 2 - 66, 97, 92); ger(c, w / 2 + 84, 96, 54); ger(c, w / 2 + 128, 95, 40); } }),
  acts: [
    main(192, {
      live: (c, t) => {
        smoke(c, -66, 42, 54, t);
        for (const [x, i] of [[-96, 0], [-26, 1]] as const) banner(c, x, GROUND - 2, 62, t + i);
        const y = GROUND + 9;
        const k = loop(t, 7);
        const give = pulse(k, 0.8, 5.6, 1);
        // Өгөх алт хоёрын гар дундуур дамжина
        const pass = during(k, 2.2, 3.4);
        const [xa, xb] = [-20, 22];
        const nugget = (x: number, yy: number) => {
          glow(c, x, yy - 3, 15, "rgba(255,226,110,.75)", "rgba(255,200,70,0)");
          c.fillStyle = "#c9861c";
          poly(c, [[x - 7, yy], [x - 4.4, yy - 6], [x + 4.4, yy - 6], [x + 7, yy]]);
          c.fillStyle = "#ffd75a";
          poly(c, [[x - 5, yy - 1.4], [x - 3.4, yy - 5.4], [x + 3.4, yy - 5.4], [x + 5, yy - 1.4]]);
          c.fillStyle = "#fffbe0";
          twinkle(c, x + 3, yy - 6, 4.6, 0.5 + 0.5 * Math.sin(t * 6));
        };
        const khan: Pose = { ...idle(t, 1), turn: 0.8, bow: 0.05 + give * 0.07, arms: [[-0.05, -0.56 + give * 0.3, 0.4 + give * 0.44], [-0.05, -0.56 + give * 0.3, 0.4 + give * 0.44]], open: "flat", smile: give > 0.4 };
        const elder: Pose = { ...idle(t, 2), turn: 0.8, bow: 0.04 + give * 0.16, arms: [[-0.05, -0.6 + give * 0.36, 0.3 + give * 0.5], [-0.05, -0.6 + give * 0.36, 0.3 + give * 0.5]], open: "flat", smile: give > 0.4 };
        person(c, ROLE.khan, xa, y, 0.78, khan, SHADE.snow);
        person(c, ROLE.elderWinter, xb, y, 0.78, mirror(elder), SHADE.snow);
        const [a, b] = [grip(ROLE.khan, khan, 0), grip(ROLE.elderWinter, elder, 0)];
        const from: Pt = [xa + a[0] * 0.78, y + a[1] * 0.78];
        const to: Pt = [xb - b[0] * 0.78, y + b[1] * 0.78];
        nugget(mix(from[0], to[0], pass), mix(from[1], to[1], pass) - 1);
        // Алт хүлээх ахмадууд
        [CAST.grandmaWinter, CAST.grandpaWinter].forEach((look, i) => person(c, look, 50 + i * 26, y - 3 + i * 5, 0.74, { ...idle(t, i + 4), turn: -0.7, smile: true, pray: i === 0, arms: [[-0.1, -0.44, 0.46], [-0.1, -0.44, 0.46]] }, SHADE.snow));
        // Алттай авдар барьсан түшмэл
        const box: Pose = { ...idle(t, 8), turn: 0.6, arms: [[-0.1, -0.44, 0.5], [-0.1, -0.44, 0.5]] };
        person(c, ROLE.nobleWinter, -50, y - 3, 0.74, carry(ROLE.nobleWinter, box, (x, yy) => {
          c.fillStyle = "#8a4a24";
          c.fillRect(x - 11, yy - 6, 22, 11);
          c.fillStyle = "#ffd34d";
          c.fillRect(x - 11, yy - 1, 22, 1.4);
          for (const [dx, dy] of [[-6, -7], [0, -8], [6, -7]]) { c.fillStyle = "#ffd75a"; dot(c, x + dx, yy + dy, 3.6, 2.4); }
          c.fillStyle = "#fffbe0";
          twinkle(c, x - 4, yy - 9, 3.6, Math.max(0, Math.sin(t * 4)));
        }), SHADE.snow);
      },
    }),
  ],
};

/** Хубилайн цагаан баяр: бүгд цагаан хувцастай, цагаан морь өргөнө; Марко Поло тэмдэглэнэ */
const whitefeast: Scene = {
  pose: 2.8,
  sky: () => {},
  ground: (c, w) => {
    c.fillStyle = fade(c, 0, 0, 0, 90, "#e9e4d8", "#fbf8f0", "#e4ddcf");
    c.fillRect(0, 0, w, 91);
    // Цагаан торгон хөшиг, алтан баганууд
    for (let x = loop(w / 2, 40) - 40; x < w; x += 40) {
      c.fillStyle = fade(c, x, 0, x + 40, 0, "#ffffff", "#ded6c6", "#ffffff");
      c.fillRect(x, 8, 40, 82);
      c.fillStyle = "rgba(212,176,90,.55)";
      shape8(c, x + 20, 34);
    }
    for (const s of [-1, 1]) for (const d of [98, 158]) {
      const x = w / 2 + s * d;
      c.fillStyle = fade(c, x - 5, 0, x + 5, 0, "#fff0b4", "#e0ac3e", "#98681c");
      c.fillRect(x - 5, 6, 10, 86);
    }
    c.fillStyle = "#d9a83a";
    c.fillRect(0, 0, w, 9);
    c.fillStyle = "#fff6d8";
    for (let x = loop(w / 2, 12) - 12; x < w; x += 12) dot(c, x, 4.6, 2.4);
    c.fillStyle = fade(c, 0, 89, 0, 120, "#efe9dc", "#cbbfa8");
    c.fillRect(0, 89, w, 32);
    c.fillStyle = "#ffffff";
    poly(c, [[w / 2 - 40, 90], [w / 2 + 40, 90], [w / 2 + 74, 121], [w / 2 - 74, 121]]);
    c.fillStyle = "#e0ac3e";
    c.fillRect(0, 88, w, 1.6);
  },
  acts: [
    side(1, 52, { live: (c, t) => crowd(c, t, [[ROLE.whiteWoman, -11, GROUND + 6, K, 0.6], [ROLE.whiteMan, 12, GROUND + 9, K, 0.6]], "clap", SHADE.dry) }),
    main(194, {
      still: (c) => throne(c, 0, GROUND - 4, 0.92, "#f3eee2"),
      live: (c, t) => {
        person(c, ROLE.khan, -9, GROUND - 6, 0.62, { seat: 36, turn: 0.1, blink: blink(t, 1), smile: true, nod: 0.04 + Math.max(0, Math.sin(t)) * 0.06, arms: [[0.12, -0.56, 0.4], [0.02, -0.5, 0.46]], open: "flat", feet: [[0.05, 0.3, 0], [0.05, 0.3, 0]] }, "rgba(0,0,0,0)");
        person(c, ROLE.khatun, 12, GROUND - 6, 0.6, { seat: 36, turn: -0.1, blink: blink(t, 2), smile: true, arms: [[-0.1, -0.56, 0.4], [-0.1, -0.56, 0.4]], feet: [[0.05, 0.3, 0], [0.05, 0.3, 0]] }, "rgba(0,0,0,0)");
        // Цагаан морь хөтөлсөн хүн
        const step = Math.sin(t * 0.5) * 3;
        at(c, 58 + step, GROUND + 9, 0.6, () => {
          c.fillStyle = SHADE.dry;
          dot(c, 0, 1, 46, 5);
          drawHorse(c, { ...HORSES.grey, saddle: "#e0ac3e", cloth: "#fffaf0" }, { phase: 0.1 + t * 0.02, kind: "stand" });
        }, true);
        person(c, ROLE.whiteMan, 31, GROUND + 12, 0.74, { ...idle(t, 3), turn: -0.6, bow: 0.14 + Math.max(0, Math.sin(t * 0.9)) * 0.14, arms: [[-0.08, -0.1, 0.62], [0.05, 0.1, -0.2]], open: "flat", smile: true }, SHADE.dry);
        const p: Pose = { ...KNEELING, bow: 0.2 + Math.max(0, Math.sin(t * 0.9 + 2)) * 0.2, arms: [[-0.06, 0.1, 0.74], [-0.06, 0.1, 0.74]], open: "flat" };
        person(c, ROLE.whiteElder, -36, GROUND + 11, 0.7, p, SHADE.dry);
        const [hx, hy] = grip(ROLE.whiteElder, p, 0);
        at(c, -36, GROUND + 11, 0.7, () => { c.fillStyle = "#ffffff"; for (const dx of [-3, 3]) { c.beginPath(); c.moveTo(hx + dx - 4, hy); for (let q = 0; q <= 1.01; q += 0.25) c.lineTo(hx + dx + 3 + Math.sin(t * 2.6 - q * 3) * q * 2, hy + q * 24); for (let q = 1; q >= 0; q -= 0.25) c.lineTo(hx + dx - 4 + Math.sin(t * 2.6 - q * 3) * q * 2, hy + q * 24); c.fill(); } });
        // Марко Поло дэвтэртээ тэмдэглэнэ
        const write = Math.sin(t * 9) * 0.03;
        person(c, ROLE.marco, -76, GROUND + 10, 0.78, { ...idle(t, 6), turn: 0.62, nod: 0.12 + Math.sin(t * 0.6) * 0.08, arms: [[-0.1, -0.38, 0.5], [-0.14 + write, -0.3, 0.52]], hold: [(x, y) => { c.fillStyle = "#7a4a2a"; c.fillRect(x - 5, y - 11, 13, 13); c.fillStyle = "#fff8e6"; c.fillRect(x - 4, y - 10, 11, 11); for (let i = 0; i < 4; i++) line(c, "#6b4a2e", 0.6, [x - 2.6, y - 8 + i * 2.4], [x + 5, y - 8 + i * 2.4]); }, (x, y) => { line(c, "#f4f0e6", 1.6, [x - 3, y - 13], [x + 1, y + 1]); }] }, SHADE.dry);
      },
    }),
    side(2, 52, { live: (c, t) => crowd(c, t + 1, [[ROLE.whiteElder, -11, GROUND + 9, K, -0.6], [ROLE.whiteWoman, 13, GROUND + 6, K, -0.6]], "clap", SHADE.dry) }),
  ],
  front: (c, w, t) => {
    // Салхинд эргэлдэх цагаан хадаг, цасан дэлбээ
    for (let i = 0; i < Math.round(w / 26); i++) {
      const q = loop(t / (7 + rand(i) * 4) + rand(i + 3), 1);
      c.fillStyle = i % 3 ? "rgba(255,255,255,.95)" : "rgba(240,196,90,.8)";
      dot(c, loop(rand(i + 8) * w + Math.sin(q * 9 + i) * 8, w), -4 + q * 122, 1.5, 0.5 + Math.abs(Math.sin(t * 2.4 + i)), t + i);
    }
  },
};
/** Өлзий хээ: хялбаршуулсан */
function shape8(c: Ctx, x: number, y: number) {
  c.lineWidth = 1.4;
  c.strokeStyle = "rgba(208,168,80,.6)";
  c.beginPath();
  for (const [dx, dy] of [[-4, 0], [4, 0], [0, -4], [0, 4]]) c.rect(x + dx - 4, y + dy - 4, 8, 8);
  c.stroke();
}

// Есүнгэгийн харваа: нэг давталт 11 секунд
const AIMED: Pose = { turn: 0.1, look: 0.72, arms: [null, [0.96, 0.16, 0.14]], feet: [[0.12, 0, 0], [0.12, 0, 0]] };
const ARCHERY: [number, Pose][] = [[0.4, { ...AIMED, look: 0.4, nod: 0.2, arms: [null, [0.62, -0.5, 0.36]] }], [1.3, AIMED], [2.6, { ...AIMED, lean: -0.06 }], [5, { ...AIMED, lean: -0.06 }], [6, { ...AIMED, arms: [null, [0.4, -0.4, 0.3]] }], [7.4, { ...AIMED, turn: 0.3, arms: [null, [0.36, 0.7, 0.2]], smile: true }], [10, { ...AIMED, turn: 0.3, arms: [null, [0.36, 0.7, 0.2]], smile: true }]];
/** Есүнгэ 335 алдын зайд харвана; ноёд баярлаж, гэрэлт хөшөө босно */
const yesunge: Scene = {
  pose: 8.4,
  ...autumn({ sky: ["#1f5fb4", "#8ac0ee", "#ffe9b8"], deco: (c, w) => { ger(c, w / 2 - 118, 95, 46, false); ger(c, w / 2 - 84, 94, 32, false); } }),
  acts: [
    side(1, 50, { live: (c, t) => crowd(c, t, [[ROLE.nobleGreen, -10, GROUND + 5, K, 0.7], [ROLE.noblePurple, 12, GROUND + 8, K, 0.7]], "cheer", SHADE.dry) }),
    main(196, {
      live: (c, t) => {
        const k = loop(t, 11);
        const [x, y, s] = [-62, GROUND + 8, 0.8];
        const look = ROLE.judge;
        const d = k < 3 ? during(k, 1.5, 2.6) : 1 - during(k, 3, 3.06);
        const p: Pose = { ...play(k, ARCHERY), blink: blink(t) && !(k > 2 && k < 3.4) };
        const [bx, by] = grip(look, p, 1);
        const nock: Pt = [bx - 11 - d * 27, by - d * 0.6];
        const back = k < 3 ? 0 : pulse(k, 3, 4.4, 0.16);
        const draws = k < 5.6;
        if (draws) {
          const to: Pt = k < 3 ? [nock[0] - 2.4, nock[1] + 0.6] : [mix(bx - 13, bx - 47, back), by];
          p.grab = [[to[0], to[1], 7], null];
          p.touch = 1;
        }
        p.hold = [draws ? fist : null, () => {
          warBow(c, bx, by, nock[0], nock[1], d);
          if (k < 3) arrow(c, nock[0], nock[1]);
        }];
        person(c, look, x, y, s, p, SHADE.dry);
        // Сум урт нуман замаар ниснэ
        const q = (k - 3) / 1.5;
        const target: Pt = [80, 88];
        const from: Pt = [x + bx * s, y + by * s];
        const fly = (v: number): Pt => [mix(from[0], target[0], v), mix(from[1], target[1], v) - Math.sin(v * Math.PI) * 30 * (1 - v * 0.2)];
        if (q > 0 && q < 1) {
          c.strokeStyle = "rgba(255,255,255,.55)";
          c.lineWidth = 0.9;
          c.beginPath();
          for (let i = 0; i <= 12; i++) c.lineTo(...fly((q * i) / 12));
          c.stroke();
          const [ax, ay] = fly(q);
          const [nx, ny] = fly(q + 0.02);
          c.save();
          c.translate(ax, ay);
          c.rotate(Math.atan2(ny - ay, nx - ax));
          at(c, 0, 0, 0.5, () => arrow(c, -40, 0));
          c.restore();
        }
        // Бай: алсад; оноход оч үсэрнэ
        at(c, 82, 97, 1, () => {
          c.fillStyle = SHADE.dry;
          dot(c, 0, 0, 10, 2);
          line(c, "#7a5230", 2, [0, 0], [0, -16]);
          c.fillStyle = "#f4ead0";
          dot(c, 0, -12, 6);
          c.fillStyle = "#c2303a";
          dot(c, 0, -12, 3.6);
          c.fillStyle = "#ffd34d";
          dot(c, 0, -12, 1.5);
          if (q >= 1) at(c, 0, -12, 0.34, () => { c.rotate(0.5); arrow(c, -46, 0); });
        });
        const hit = k - 4.5;
        if (hit > 0 && hit < 0.9) { c.fillStyle = `rgba(255,226,110,${1 - hit / 0.9})`; for (let i = 0; i < 8; i++) star(c, 82 + Math.cos(i * 0.785) * hit * 24, 85 + Math.sin(i * 0.785) * hit * 24, 2.4, i, 0.4); }
        // «Чингисийн чулууны бичиг»: газраас ургаж гэрэлтэнэ
        const rise = during(k, 5.4, 7.2) * (1 - during(k, 10.4, 11));
        if (rise) {
          c.save();
          c.beginPath();
          c.rect(-10, -20, 70, GROUND + 26);
          c.clip();
          c.translate(26, GROUND + 6 + (1 - rise) * 72);
          glow(c, 0, -36, 50, "rgba(255,226,130,.55)", "rgba(255,210,90,0)");
          c.fillStyle = fade(c, -17, 0, 17, 0, "#c9cdd6", "#9aa1ae", "#6d7482");
          shape(c, "M-16 0 L-17 -58 Q-14 -68 -4 -69 L8 -70 Q16 -67 17 -58 L16 0 Z");
          for (let i = 0; i < 5; i++) script(c, -10.4 + i * 5.4, -61, i === 4 ? 30 : 54, "#fff1b8", i + 11, 0.86);
          c.restore();
        }
        // Баярлах ноёд ард нь
        crowd(c, t, [[ROLE.nobleBlue, -32, 99, 0.52, 0.7], [CAST.warrior, -14, 97, 0.5, 0.7]], k > 4.6 && k < 9 ? "cheer" : "listen", SHADE.dry);
      },
    }),
  ],
};

export const EMPIRE = { birth, kuraltai, ranks, script: writing, relay, caravan, monument, law, gold, whitefeast, yesunge } satisfies Record<string, Scene>;
