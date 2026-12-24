"use client";

import { useEffect } from "react";

/** Дэлгэц дүүрэн цонх (чат, мэдээ, тоглоом) нээлттэй байхад ард байгаа хуудас гүйлгэгдэхгүй */
export function useScrollLock() {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);
}
