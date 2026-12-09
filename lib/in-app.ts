// Сайт утсан дээрх аппын «Сайт» хэсэгт (iframe) нээгдсэн эсэх. Апп iframe-д APP_FRAME_NAME нэр өгнө — сайт доторх
// шилжилтүүдэд ч window.name хадгалагдана. Тэгвэл <html data-in-app> болж, «in-app:hidden» class-тай зүйлс нуугдана
// (app/globals.css). Апп дотор алба хаагчдад хэрэггүй хэсгүүд: Дурсамж, Апп татах (аль хэдийн апп дотор), Админ.
// Энгийн хөтчөөр сайтад ороход юу ч өөрчлөгдөхгүй.

export const APP_FRAME_NAME = "zkh013-app";

/** Апп доторх сайтын цэс, хөлөөс нуух холбоосууд */
export const HIDDEN_IN_APP: readonly string[] = ["/ahmad", "/download"];

/** Hydration-аас өмнө ажиллана — анивчихгүй */
export const IN_APP_SCRIPT = `if(window.name===${JSON.stringify(APP_FRAME_NAME)})document.documentElement.setAttribute("data-in-app","")`;
