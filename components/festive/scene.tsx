"use client";

import dynamic from "next/dynamic";
import type { SceneProps } from "@/components/festive/scene/canvas";
import { cn } from "@/lib/utils";

// Зурдаг код нь том тул баярын өдрүүдэд л, хуудас ачаалагдсаны дараа тусад нь татна
const SceneCanvas = dynamic(() => import("@/components/festive/scene/canvas").then((m) => m.SceneCanvas), { ssr: false });

/**
 * Баярын хөдөлгөөнт зураг: дүрүүд, амьтад, уламжлалт эд зүйлс (scene/). className — байрлал (relative, absolute) ба өндөр.
 * covered — дээгүүр нь бүтэн дэлгэцийн цонх нээлттэй: байр нь үлдэж, зурахгүй (хөтөч өөрөө мэддэггүй)
 */
export function FestiveScene({ className, covered, ...props }: SceneProps & { className: string; covered?: boolean }) {
  return (
    <div aria-hidden data-bayar="scene" className={cn("pointer-events-none overflow-hidden", className)}>
      {!covered && <SceneCanvas {...props} />}
    </div>
  );
}
