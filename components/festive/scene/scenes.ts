import type { HolidayId } from "@/lib/festive";
import type { Scene } from "@/components/festive/scene/scene";
import { tsergiinOdor } from "@/components/festive/scene/army";
import { ahmad, hicheel } from "@/components/festive/scene/autumn";
import { burhanBagsh } from "@/components/festive/scene/buddha";
import { chinggisHaan } from "@/components/festive/scene/khaan";
import { gerBul, martiin8 } from "@/components/festive/scene/spring";
import { ehUres, naadam, zaluuchuud } from "@/components/festive/scene/summer";
import { shineJil, tsagaanSar, tusgaarTogtnol, ulsTunhaglasan, undsenHuuli } from "@/components/festive/scene/winter";

/** Баяр бүрийн хөдөлгөөнт зураг */
export const SCENES: Record<HolidayId, Scene> = {
  "shine-jil": shineJil,
  "undsen-huuli": undsenHuuli,
  "tsagaan-sar": tsagaanSar,
  "martiin-8": martiin8,
  "tsergiin-odor": tsergiinOdor,
  "ger-bul": gerBul,
  "eh-ures": ehUres,
  "burhan-bagsh": burhanBagsh,
  naadam,
  zaluuchuud,
  hicheel,
  ahmad,
  "chinggis-haan": chinggisHaan,
  "uls-tunhaglasan": ulsTunhaglasan,
  "tusgaar-togtnol": tusgaarTogtnol,
};
