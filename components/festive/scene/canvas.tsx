"use client";

import type { HolidayId } from "@/lib/festive";
import { SCENES } from "@/components/festive/scene/scenes";
import { Stage, type StageProps } from "@/components/festive/scene/stage";

export type SceneProps = Omit<StageProps, "scene"> & { id: HolidayId };

/** Баярын хөдөлгөөнт зураг. Зөвхөн components/festive/scene.tsx-ээс (тусдаа багцаар ачаална) */
export const SceneCanvas = ({ id, ...stage }: SceneProps) => <Stage scene={SCENES[id]} {...stage} />;
