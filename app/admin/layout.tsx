import { redirect } from "next/navigation";
import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { getCurrentAccess } from "@/lib/auth-role";
import { ROLE_LABELS, SUPER_ADMIN_LABEL, canManageTraining, canReview, handlesMessages, isHrRole, isNewsRole } from "@/lib/roles";
import { FestiveGarland } from "@/components/festive/decor";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { role, superAdmin } = await getCurrentAccess();

  if (!role) {
    redirect("/");
  }

  const links = [
    { href: "/admin", label: "Хянах самбар" },
    ...(isNewsRole(role)
      ? [
          {
            href: "/admin/news",
            label: role === "admin" ? "Мэдээ удирдах" : role === "moderator" ? "Хянах жагсаалт" : "Миний мэдээ",
          },
        ]
      : []),
    // «Дурсамж» хэсгийн пост хянах — хянагч, админ
    ...(canReview(role) ? [{ href: "/admin/ahmad", label: "Дурсамжийн пост" }] : []),
    // Сургалт бэлтгэл — админ, нийтлэгч
    ...(canManageTraining(role) ? [{ href: "/admin/training", label: "Сургалтын материал" }] : []),
    // Хүний нөөц — нийтэд биш, зөвхөн админ болон хүний нөөц
    ...(isHrRole(role)
      ? [
          { href: "/admin/attendance", label: "Ирц" },
          { href: "/admin/duty", label: "Харуул хоногийн манаа" },
          { href: "/admin/personnel", label: "Алба хаагчид" },
          { href: "/admin/devices", label: "Утасны бүртгэл" },
          { href: "/admin/alerts", label: "Зарлан мэдээлэх" },
          { href: "/admin/readiness", label: "Дохионы бэлэн байдал" },
          { href: "/admin/bus", label: "Автобус" },
        ]
      : []),
    // Сайтын «Холбоо барих»-аар ирсэн зурвас, чатботын хариулт — админ, хүний нөөц, нийтлэгч
    ...(handlesMessages(role) ? [{ href: "/admin/messages", label: "Ирсэн зурвас" }, { href: "/admin/chatbot", label: "Чатбот" }] : []),
    ...(role === "admin"
      ? [
          { href: "/admin/holidays", label: "Баяр, дуу" },
          { href: "/admin/users", label: "Хэрэглэгч, эрх" },
        ]
      : []),
    // Хэн, хэзээ, юу хийсэн — зөвхөн супер админ
    ...(superAdmin ? [{ href: "/admin/activity", label: "Үйлдлийн бүртгэл" }] : []),
  ];

  return (
    <div className="relative min-h-screen bg-background flex">
      {/* Баярын өдрүүдэд дээд ирмэгээр чимэглэл — цэсний баруун талд (хуудастайгаа гүйлгэгдэнэ, ажилд саад болохгүй) */}
      <FestiveGarland className="absolute left-64 right-0 top-0 z-10" />
      <aside className="w-64 shrink-0 border-r border-border bg-card flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-border">
          <span className="font-bold tracking-widest">
            <span className="text-primary">013</span> ADMIN
          </span>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="block px-3 py-2 rounded-md text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-border flex items-center justify-between">
          <span className="text-xs text-muted-foreground uppercase tracking-wide">
            {superAdmin ? SUPER_ADMIN_LABEL : ROLE_LABELS[role]}
          </span>
          <UserButton />
        </div>
        {/* Компьютерийн апп (data-desktop-app) дотор удирдлагын самбар нээгдсэн бол чат руу нь буцаана — утсан дээрх
            шигээ «Сайт руу» биш (апп сайтын нүүрийг харуулахгүй). Энгийн хөтөч дээр урьдын адил «Сайт руу буцах». */}
        <Link href="/app?tab=chat" className="hidden p-4 text-xs text-muted-foreground hover:text-primary border-t border-border desktop:block">
          ← Апп (чат) руу буцах
        </Link>
        <Link href="/" className="p-4 text-xs text-muted-foreground hover:text-primary border-t border-border desktop:hidden">
          ← Сайт руу буцах
        </Link>
      </aside>
      <main className="flex-1 p-8 overflow-y-auto">{children}</main>
    </div>
  );
}
