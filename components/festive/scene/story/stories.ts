import type { Scene } from "@/components/festive/scene/scene";
import { EMPIRE } from "@/components/festive/scene/story/empire";
import { FAITH } from "@/components/festive/scene/story/faith";
import { GAMES } from "@/components/festive/scene/story/games";
import { LIBERTY } from "@/components/festive/scene/story/liberty";
import { REPUBLIC } from "@/components/festive/scene/story/republic";
import type { HolidayId } from "@/lib/festive";

// Түүхийн бүлэг бүрийн хөдөлгөөнт зураг (lib/holiday-history.ts-ийн scene). Баярын өөрийнх нь зураг (scenes.ts) ч бүлэгт тохирч болно.
export const STORIES = { ...EMPIRE, ...FAITH, ...LIBERTY, ...REPUBLIC, ...GAMES } satisfies Record<string, Scene>;
export type StoryId = keyof typeof STORIES;
export type SceneId = StoryId | HolidayId;
