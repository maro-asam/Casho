/**
 * Tells Casho's owners that a scheduled job stopped, keeps failing, or came
 * back: the admin Telegram chat (TELEGRAM_CHAT_ID, where top-up requests
 * already go) and an email to every super admin. Never throws.
 */
import { UserRole } from "@prisma/client";
import { isMailConfigured } from "@/lib/mail";
import { deliver } from "@/lib/notifications/email/deliver";
import { esc, renderEmail } from "@/lib/notifications/email/layout";
import { sendTelegramMessage } from "@/lib/notifications/telegram";
import { prisma } from "@/lib/prisma";
import type { AlertMessage, CronJobKey } from "./jobs";

function adminUrl(path: string) {
  const base = process.env.APP_URL || `https://app.${process.env.ROOT_DOMAIN || "casho.store"}`;
  return `${base.replace(/\/$/, "")}${path}`;
}

export async function alertAdmins(job: CronJobKey, message: AlertMessage) {
  const link = adminUrl("/admin#cron");
  const text = [message.heading, "", ...message.lines, "", link].join("\n");

  await sendTelegramMessage(text).catch((error) => console.error("[cron alert] telegram", error));

  try {
    if (!isMailConfigured()) return;
    const admins = await prisma.user.findMany({ where: { role: UserRole.SUPER_ADMIN }, select: { email: true } });
    const [intro, ...rest] = message.lines;
    const html = renderEmail({
      brand: { name: "كاشو", logo: null, accent: "#1447e6", url: adminUrl("/admin") },
      preheader: intro ?? message.heading,
      heading: message.heading,
      intro: intro ?? "",
      body: rest.map((line) => `<p style="margin:0 0 12px;font-size:14px;color:#374151;">${esc(line)}</p>`).join(""),
      cta: { label: "افتح لوحة الأدمن", href: link },
      footer: "تنبيه تلقائي من مراقبة المهام المجدولة في كاشو، وصل لكل الـ super admins.",
    });
    await Promise.all(
      admins.map((admin) =>
        deliver({ to: admin.email, subject: message.subject, html, text, fromName: "Casho" }, { kind: "CRON_ALERT", refId: job }),
      ),
    );
  } catch (error) {
    console.error("[cron alert] email", error);
  }
}
