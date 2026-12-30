// Сервер асахад нэг удаа ажиллана: зогсохдоо урсгалуудаа хаахыг бүртгэнэ; харуул хоногийн манааны өдрийн «Тайван
// хоноорой» мэдэгдэл, товлосон зарлан мэдээллийг хуваарьт оруулж, чатын хуучин хадгалалт, хүчингүй болсон төхөөрөмжийн
// мэдээллийг цэвэрлэнэ. Зөвхөн ангийн сервер дээр — хуучин Vercel хуулбар бүх хүсэлтийг unit013.mn руу шилжүүлдэг.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && !process.env.VERCEL) {
    const { closeStreamsOnShutdown } = await import("./lib/shutdown");
    closeStreamsOnShutdown();
    const { startDutyReminders } = await import("./lib/duty-reminders");
    startDutyReminders();
    const { startAlertScheduler } = await import("./lib/alerts");
    startAlertScheduler();
    const { startChatFileSweeper } = await import("./lib/chat-files");
    startChatFileSweeper();
    const { migrateLegacyChat } = await import("./lib/chat-migrate");
    const { migrateChatDelivery, startChatSettler } = await import("./lib/chat-delivery");
    // Чат хүний бүх төхөөрөмжид (утас, компьютер) очдог болсон — өмнөх зурвасуудыг шилжүүлж, цаг тутам цэвэрлэнэ
    migrateLegacyChat()
      .then(migrateChatDelivery)
      .catch((err) => console.error("[chat] хуучин чатыг цэвэрлэж чадсангүй:", err));
    startChatSettler();
    const { startDeviceWiper } = await import("./lib/device-wipe");
    startDeviceWiper();
    // Удирдлагатай өмнө бичилцсэн хүмүүс чатаа үргэлжлүүлнэ (давхардуулахгүй тул асах бүрд)
    const { rememberConversations } = await import("./lib/chat-access");
    rememberConversations().catch((err) => console.error("[chat] удирдлагын өмнөх чатыг бүртгэж чадсангүй:", err));
  }
}
