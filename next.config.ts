import type { NextConfig } from "next";

// Бүх хуудсанд: өөр сайтын iframe дотор оруулж хууран мэхлэх (clickjacking), файлын төрлийг хөтөч
// таах, хаягийг гадагш задруулах, камер/микрофон/байршил ашиглахаас сэргийлнэ.
// HSTS — хөтөч unit013.mn-д зөвхөн https-ээр хандана (нэг жил); frame-ancestors clickjacking-аас, base-uri,
// object-src нь хортой <base>, plugin тарихаас хамгаална. script-src-ийг энд тавихгүй — Next, Clerk-ийн
// inline скриптүүдтэй зөрчилдөж аппыг унагаах эрсдэлтэй.
const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  // HSTS — зөвхөн production (https) дээр. Хөгжүүлэлт, тестийн http://localhost дээр илгээхгүй (хөтөч түүнийг https
  // рүү шилжүүлж нэвтрэлт, уншилтыг эвдэхээс сэргийлнэ).
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]
    : []),
];

const nextConfig: NextConfig = {
  // Ямар технологи ашигласныг (X-Powered-By: Next.js) зарлахгүй
  poweredByHeader: false,
  // Хөгжүүлэлтийн горимын «N» тэмдэг утасны аппын доод цэсийг (Нүүр товч) дарахгүй — зөвхөн next dev-д
  devIndicators: { position: "top-right" },
  images: {
    // Админ хэсгээс upload хийсэн мэдээний зургууд (Vercel Blob) болон YouTube видеоны зураг
    remotePatterns: [
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com", port: "", search: "" },
      { protocol: "https", hostname: "i.ytimg.com", pathname: "/vi/**", port: "", search: "" },
    ],
  },
  // Сайт ангийн сервер дээр unit013.mn-ээр ажилладаг. Хуучин Vercel хуулбар (өөр өгөгдлийн сантай) Google-д
  // давхардал үүсгэхгүйн тулд бүх хүсэлтийг албан ёсны домэйн руу байнга шилжүүлнэ
  async redirects() {
    return process.env.VERCEL
      ? [{ source: "/:path*", destination: "https://unit013.mn/:path*", permanent: true }]
      : [];
  },
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      {
        // Зарлан мэдээллийн аппын service worker — шинэчлэл утсанд шууд хүрэхийн тулд кэшлэхгүй
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }],
      },
      {
        // Монгол бичгийн фонт, баярын дуу: файлын нэрэнд хувилбар нь орсон тул хөтөч удаан хадгална (дууг дахин татахгүй)
        source: "/:dir(fonts|music)/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        // Баярын чимэглэл, зураг: хуудас бүрд дахин асуухгүй, өөрчилбөл нэг хоногийн дотор шинэчлэгдэнэ
        source: "/holiday/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ];
  },
};

export default nextConfig;
