import "server-only";
import { redirect } from "next/navigation";
import { getCurrentAccess, getCurrentRole } from "@/lib/auth-role";
import { canManageTraining, handlesMessages, isHrRole, isNewsRole } from "@/lib/roles";

/** Зөвхөн админд зориулсан хуудсанд: бусад эрхтэй бол хянах самбар руу буцаана */
export async function requireAdmin() {
  if ((await getCurrentRole()) !== "admin") redirect("/admin");
}

/** Үйлдлийн бүртгэл — зөвхөн супер админ */
export async function requireSuperAdmin() {
  if (!(await getCurrentAccess()).superAdmin) redirect("/admin");
}

/** Мэдээний хуудсууд — админ, хянагч, нийтлэгч */
export async function requireNewsRole() {
  if (!isNewsRole(await getCurrentRole())) redirect("/admin");
}

/** Сургалтын материал — админ, нийтлэгч (сургалт бэлтгэлийг хариуцна) */
export async function requireTrainingRole() {
  if (!canManageTraining(await getCurrentRole())) redirect("/admin");
}

/** Ирсэн зурвас — админ, хүний нөөц, нийтлэгч */
export async function requireMessagesRole() {
  if (!handlesMessages(await getCurrentRole())) redirect("/admin");
}

/** Ирц, алба хаагчид, утасны бүртгэл, зарлан мэдээлэх — зөвхөн админ, хүний нөөц */
export async function requireHrRole() {
  if (!isHrRole(await getCurrentRole())) redirect("/admin");
}
