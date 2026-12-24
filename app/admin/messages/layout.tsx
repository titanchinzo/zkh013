import { requireMessagesRole } from "@/lib/admin-guard";

export default async function AdminMessagesLayout({ children }: { children: React.ReactNode }) {
  await requireMessagesRole();
  return children;
}
