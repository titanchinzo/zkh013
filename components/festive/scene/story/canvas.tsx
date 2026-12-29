"use client";

import { useEffect, useState } from "react";
import type { Scene } from "@/components/festive/scene/scene";
import { SCENES } from "@/components/festive/scene/scenes";
import { Stage } from "@/components/festive/scene/stage";
import { STORIES, type SceneId } from "@/components/festive/scene/story/stories";
import type { HolidayId } from "@/lib/festive";

const all: Record<SceneId, Scene> = { ...STORIES, ...SCENES } satisfies Record<HolidayId, Scene>;
/** Шинэ зураг бүрэн тодорч гарах хүртэл (stage.tsx-ийн duration-500 + анхны кадр) хуучин нь доор нь үлдэнэ */
const SWAP_MS = 900;

/** Түүхийн бүлгийн зураг: scene солигдоход шинэ нь хуучныхаа дээр зөөлөн тодорно. Зөвхөн story-scene.tsx-ээс (тусдаа багцаар ачаална) */
export function StoryCanvas({ scene }: { scene: SceneId }) {
  const [shown, setShown] = useState([{ n: 0, scene }]);
  const top = shown[shown.length - 1];
  if (top.scene !== scene) setShown([top, { n: top.n + 1, scene }]);

  useEffect(() => {
    if (shown.length < 2) return;
    const timer = setTimeout(() => setShown((list) => list.slice(-1)), SWAP_MS);
    return () => clearTimeout(timer);
  }, [shown]);

  return shown.map(({ n, scene: id }) => <Stage key={n} scene={all[id]} kind="card" />);
}
