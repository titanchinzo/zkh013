// Windows, Ubuntu компьютерт суулгадаг апп (desktop/ хавтас, Electron). Апп нь unit013.mn/app-ыг өөрийн цонхонд нээдэг
// тул сайт шинэчлэгдэхэд апп ч шинэчлэгдэнэ — суулгах файлыг зөвхөн аппын бүрхүүл (tray, мэдэгдэл) өөрчлөгдөхөд дахин
// гаргана. Шинэ хувилбар гаргахад desktop/package.json-ийн version, серверийн /srv/zkh013/uploads/desktop дахь файлууд,
// энэ файлыг хамт шинэчилнэ (README «Компьютерийн апп»).
export const DESKTOP_APP = {
  // Суулгах файлыг серверт байршуулаагүй бол false — «Апп татах» хуудсанд компьютерийн хэсэг харагдахгүй
  released: true,
  version: "1.0.0",
  windows: "/uploads/desktop/unit013-1.0.0-setup.exe",
  linux: "/uploads/desktop/unit013_1.0.0_amd64.deb",
};
