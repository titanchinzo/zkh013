// Google-ээр нэвтрэх товч. Production Clerk-д Google Cloud-ийн OAuth client (ID, secret) тохируулсны дараа true болгоно
// (README «Google-ээр нэвтрэх»). Тохируулаагүй үед товч нь алдаа өгдөг тул нууна. Компьютерийн апп дотор Google
// нэвтрэлт ажилладаггүй (Google өөрийн нэвтрэлтийг аппын цонхонд хориглодог) — апп «Хөтчөөр нэвтрэх»-ээр үндсэн
// хөтөч дээр нэвтэрнэ (app/desktop-login).
export const GOOGLE_SIGN_IN = false;

// Компьютерийн апп хөтчөөс нэвтрэх тасалбарыг хүлээн авах 127.0.0.1-ийн порт, хүлээлтийн дугаар (desktop/main.js)
export const isLoopbackPort = (port: number) => Number.isInteger(port) && port >= 1024 && port <= 65535;
export const isSignInState = (state: string) => /^[A-Za-z0-9_-]{43}$/.test(state);
