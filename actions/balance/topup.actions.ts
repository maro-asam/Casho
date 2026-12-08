"use server";

import { readMainVisit, recordServerEvent } from "@/lib/analytics/server-events";
import {
  NotificationType,
  TopupMethod,
  TopupRequestStatus,
} from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { MustOwnStore } from "@/actions/auth/auth-helpers.actions";
import { requireUserId } from "@/actions/auth/require-user-id.actions";
import { sendTelegramMessage } from "@/lib/notifications/telegram";
import {
  createNotification,
  formatPiastersAsEgp,
} from "@/lib/notifications/in-app";
import { TOPUP_METHODS } from "@/constants/topup";
import { createKashierSession, getKashierConfig } from "@/lib/kashier";
import { dashboardCallbackBase } from "@/lib/payments/callback-base";
import { KASHIER_SESSION_TTL_MINUTES } from "@/lib/payments/kashier-topup";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

type CreateTopupRequestInput = {
  storeId: string;
  amount: number; // بالقروش
  method: TopupMethod;
  note?: string;
  transferRef?: string;
  receiptImage?: string;
};

type ActionResult = {
  success: boolean;
  message: string;
};

const methodLabels: Record<TopupMethod, string> = {
  INSTAPAY: "إنستا باي",
  VODAFONE_CASH: "فودافون كاش",
  BANK_TRANSFER: "تحويل بنكي",
  KASHIER: "Kashier",
  PAYMOB: "Paymob",
};

function isValidTopupAmount(amount: number) {
  return Number.isInteger(amount) && amount >= 1000; // أقل حاجة 10 جنيه
}

/** Analytics Center: a merchant started paying Casho (the payment itself is verified from the ledger). */
async function recordPaymentInitiated(storeId: string, topupRequestId: string, amount: number, method: TopupMethod) {
  await recordServerEvent({
    name: "payment_initiated",
    scope: "APP",
    dedupeKey: `payment_initiated_${topupRequestId}`,
    refId: storeId,
    value: amount,
    props: { method: method.toLowerCase() },
    visit: await readMainVisit(),
  });
}

export async function CreateTopupRequestAction({
  storeId,
  amount,
  method,
  note,
  transferRef,
  receiptImage,
}: CreateTopupRequestInput): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    await MustOwnStore(storeId, userId);

    if (!isValidTopupAmount(amount)) {
      return {
        success: false,
        message: "قيمة الشحن غير صحيحة",
      };
    }
    // Only the manual transfers; a card / wallet top-up goes through InitiateKashierTopupAction.
    if (!TOPUP_METHODS.some((m) => m.value === method)) {
      return { success: false, message: "طريقة الشحن مش متاحة" };
    }

    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: { id: true, name: true },
    });

    if (!store) {
      return {
        success: false,
        message: "المتجر غير موجود",
      };
    }

    const topupRequest = await prisma.topupRequest.create({
      data: {
        storeId,
        amount,
        method,
        status: TopupRequestStatus.PENDING,
        note: note?.trim() || null,
        transferRef: transferRef?.trim() || null,
        receiptImage: receiptImage?.trim() || null,
      },
      select: { id: true },
    });
    await recordPaymentInitiated(storeId, topupRequest.id, amount, method);

    await createNotification({
      storeId,
      type: NotificationType.TOPUP_REQUEST_CREATED,
      title: "طلب شحن الرصيد اتبعت",
      message: `طلب شحن بقيمة ${formatPiastersAsEgp(amount)} قيد المراجعة.`,
      href: "/dashboard/balance",
      data: {
        topupRequestId: topupRequest.id,
        amount,
        method,
      },
    });

    await sendTelegramMessage(`
طلب شحن جديد على Casho
المتجر: ${store.name}
المبلغ: ${amount / 100} جنيه
طريقة الدفع: ${methodLabels[method] ?? method}
رقم المرجع: ${transferRef ?? "غير مضاف"}
ملاحظات: ${note ?? "لا يوجد"}
راجع الطلب: ${process.env.NEXT_PUBLIC_APP_URL}/admin/topup-requests
`);

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/balance");
    revalidatePath("/dashboard/balance/topup");
    revalidatePath("/dashboard/notifications");
    revalidatePath("/admin/topup-requests");

    return {
      success: true,
      message: "تم إرسال طلب الشحن بنجاح وبانتظار المراجعة",
    };
  } catch (error) {
    console.error("CreateTopupRequestAction Error:", error);
    return {
      success: false,
      message: "حدث خطأ أثناء إنشاء طلب الشحن",
    };
  }
}

/** Payment pages one store may have open at once — a double click is fine, a loop isn't. */
const MAX_OPEN_KASHIER_TOPUPS = 5;

/**
 * Opens Kashier's hosted payment page (cards + mobile wallets) for a top-up.
 * The balance is credited by the Kashier callbacks / cron, never here.
 */
export async function InitiateKashierTopupAction(storeId: string, amountInPiasters: number): Promise<ActionResult> {
  let checkoutUrl: string;
  try {
    const userId = await requireUserId();
    await MustOwnStore(storeId, userId);

    if (!isValidTopupAmount(amountInPiasters)) {
      return { success: false, message: "قيمة الشحن غير صحيحة" };
    }

    const config = getKashierConfig();
    if (!config) {
      return { success: false, message: "الدفع الأونلاين مش متاح دلوقتي — استخدم التحويل اليدوي." };
    }

    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: { id: true, user: { select: { email: true } } },
    });
    if (!store) {
      return { success: false, message: "المتجر غير موجود" };
    }

    const open = await prisma.topupRequest.count({
      where: {
        storeId,
        method: TopupMethod.KASHIER,
        status: TopupRequestStatus.PENDING,
        createdAt: { gte: new Date(Date.now() - KASHIER_SESSION_TTL_MINUTES * 60_000) },
      },
    });
    if (open >= MAX_OPEN_KASHIER_TOPUPS) {
      return { success: false, message: "عندك محاولات دفع كتير مفتوحة. استنى شوية وجرّب تاني." };
    }

    const topupRequest = await prisma.topupRequest.create({
      data: { storeId, amount: amountInPiasters, method: TopupMethod.KASHIER, status: TopupRequestStatus.PENDING },
      select: { id: true },
    });
    await recordPaymentInitiated(storeId, topupRequest.id, amountInPiasters, TopupMethod.KASHIER);

    try {
      const callback = `${dashboardCallbackBase()}/api/payments/kashier/topup/${topupRequest.id}`;
      const session = await createKashierSession(config, {
        orderId: topupRequest.id,
        amountPiasters: amountInPiasters,
        merchantRedirect: callback,
        serverWebhook: callback,
        display: (await loadDashboardLocale()) === "en" ? "en" : "ar",
        customer: { email: store.user.email, reference: store.id },
        description: "Casho balance top-up",
        metaData: { storeId: store.id, type: "topup" },
        ttlMinutes: KASHIER_SESSION_TTL_MINUTES,
      });
      await prisma.topupRequest.update({ where: { id: topupRequest.id }, data: { checkoutId: session.id } });
      checkoutUrl = session.url;
    } catch (error) {
      // Nothing was paid: close it so it doesn't wait in the admin's list.
      await prisma.topupRequest.updateMany({
        where: { id: topupRequest.id, status: TopupRequestStatus.PENDING },
        data: { status: TopupRequestStatus.REJECTED, note: "صفحة دفع Kashier ما اتفتحتش" },
      });
      throw error;
    }
  } catch (error) {
    console.error("InitiateKashierTopupAction Error:", error);
    return { success: false, message: "مقدرناش نفتح صفحة الدفع. جرّب تاني أو استخدم التحويل اليدوي." };
  }

  redirect(checkoutUrl);
}
