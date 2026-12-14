import { NextResponse } from "next/server";
import { DESKTOP_APP } from "@/lib/desktop-app";

/**
 * Компьютерийн аппын хувилбар — апп асахдаа (6 цаг тутам) шалгаж, version нь өөрийнхөөс шинэ бол «Аппын шинэ хувилбар
 * гарлаа» гэж мэдэгдэнэ. version — мэдэгдэх хувилбар (DESKTOP_APP.announce), latest — татах хуудасны хамгийн сүүлийнх.
 */
export function GET() {
  const { announce, version, ...files } = DESKTOP_APP;
  return NextResponse.json(
    { ...files, version: announce, latest: version, page: "/download#computer" },
    { headers: { "Cache-Control": "no-store" } }
  );
}
