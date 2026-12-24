// Сайт утсан дээрх аппын «Сайт» хэсэгт (iframe) нээгдсэн эсэх. Апп iframe-д APP_FRAME_NAME нэр өгнө — сайт доторх
// шилжилтүүдэд ч window.name хадгалагдана. Тэгвэл <html data-in-app> болж, «in-app:hidden» class-тай зүйлс нуугдана
// (app/globals.css). Апп дотор алба хаагчдад хэрэггүй хэсгүүд: Апп татах (аль хэдийн апп дотор), Админ. «Дурсамж»
// апп дотор ч харагдана. Энгийн хөтчөөр сайтад ороход юу ч өөрчлөгдөхгүй.

export const APP_FRAME_NAME = "zkh013-app";

/** «Сайт» доторх шинэ жилийн тоолуурыг дарахад аппад илгээх мэдээ: тоглоомыг апп өөрөө бүтэн дэлгэцээр нээнэ */
export const OPEN_SNOW = "zkh-open-snow";

/** Апп доторх сайтын цэс, хөлөөс нуух холбоосууд */
export const HIDDEN_IN_APP: readonly string[] = ["/download"];

/**
 * Hydration-аас өмнө ажиллана — анивчихгүй. Компьютерийн аппын цонх (preload-ийн window.zkhDesktop, зөвхөн үндсэн
 * хуудсанд — «Сайт»-ын iframe-д биш) бол <html data-desktop-app>: desktop:… загвар (app/globals.css).
 */
export const IN_APP_SCRIPT =
  `if(window.name===${JSON.stringify(APP_FRAME_NAME)})document.documentElement.setAttribute("data-in-app","");` +
  `if(window.zkhDesktop)document.documentElement.setAttribute("data-desktop-app","")`;
