import "server-only";
import { redirect } from "next/navigation";
import { getCurrentRole } from "@/lib/auth-role";
import { canManageTraining, canReadMessages, isHrRole, isNewsRole } from "@/lib/roles";

/** Зөвхөн админд зориулсан хуудсанд: бусад эрхтэй бол хянах самбар руу буцаана */
export async function requireAdmin() {
  if ((await getCurrentRole()) !== "admin") redirect("/admin");
}

/** Мэдээний хуудсууд — админ, хянагч, нийтлэгч */
export async function requireNewsRole() {
  if (!isNewsRole(await getCurrentRole())) redirect("/admin");
}

/** Сургалтын материал — админ, нийтлэгч (сургалт бэлтгэлийг хариуцна) */
export async function requireTrainingRole() {
  if (!canManageTraining(await getCurrentRole())) redirect("/admin");
}

/** Ирсэн зурвас — хүний нөөц, нийтлэгч (админ хаягаар нь) */
export async function requireMessagesRole() {
  if (!canReadMessages(await getCurrentRole())) redirect("/admin");
}

/** Ирц, алба хаагчид, утасны бүртгэл, зарлан мэдээлэх — зөвхөн админ, хүний нөөц */
export async function requireHrRole() {
  if (!isHrRole(await getCurrentRole())) redirect("/admin");
}
