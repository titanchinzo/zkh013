import { NextResponse } from "next/server";
import { DESKTOP_APP } from "@/lib/desktop-app";

/** Компьютерийн аппын сүүлийн хувилбар — апп асахдаа шалгаж, хуучин бол «Шинэ хувилбар гарсан» гэж мэдэгдэнэ */
export function GET() {
  return NextResponse.json({ ...DESKTOP_APP, page: "/download#computer" }, { headers: { "Cache-Control": "no-store" } });
}
