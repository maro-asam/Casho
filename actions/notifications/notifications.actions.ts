"use server";

import { revalidatePath } from "next/cache";
import { NotificationType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/actions/auth/require-user-id.actions";
import { getDashboardContext } from "@/lib/store/store-guard";
import { memberNotificationTypes } from "@/lib/store/dashboard-sections";

export type NotificationDTO = {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  href: string | null;
  data: Prisma.JsonValue | null;
  createdAt: string;
  readAt: string | null;
};

type NotificationRow = {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  href: string | null;
  data: Prisma.JsonValue | null;
  createdAt: Date;
  readAt: Date | null;
};

function serializeNotification(notification: NotificationRow): NotificationDTO {
  return {
    id: notification.id,
    type: notification.type,
    title: notification.title,
    message: notification.message,
    href: notification.href,
    data: notification.data,
    createdAt: notification.createdAt.toISOString(),
    readAt: notification.readAt?.toISOString() ?? null,
  };
}

type NotificationScope = {
  userId: string;
  storeIds: string[];
  /** The store a team member works in, and the notification types their role covers there. */
  team: { storeId: string; types: NotificationType[] } | null;
};

async function getNotificationScope(): Promise<NotificationScope> {
  const userId = await requireUserId();
  const [stores, ctx] = await Promise.all([
    prisma.store.findMany({
      where: { userId },
      select: { id: true },
    }),
    getDashboardContext(),
  ]);
  const types = ctx && !ctx.isOwner ? memberNotificationTypes(ctx.role) : [];

  return {
    userId,
    storeIds: stores.map((store) => store.id),
    team: ctx && types.length > 0 ? { storeId: ctx.storeId, types } : null,
  };
}

/**
 * `includeTeam: false` leaves out the team store's notifications: a member can
 * read them and mark them read (one shared inbox), but only the owner deletes them.
 */
function buildScopeWhere(
  { userId, storeIds, team }: NotificationScope,
  notificationId?: string,
  { includeTeam = true }: { includeTeam?: boolean } = {},
) {
  // What a member did in the team store (an order they moved) carries their
  // userId too; it's still the store's, so it stays out of what they delete.
  const mine: Prisma.NotificationWhereInput =
    team && !includeTeam ? { userId, OR: [{ storeId: null }, { storeId: { not: team.storeId } }] } : { userId };
  const OR: Prisma.NotificationWhereInput[] = [mine];

  if (storeIds.length > 0) {
    OR.push({ storeId: { in: storeIds } });
  }

  if (team && includeTeam) {
    OR.push({ storeId: team.storeId, type: { in: team.types } });
  }

  return {
    ...(notificationId ? { id: notificationId } : {}),
    OR,
  } satisfies Prisma.NotificationWhereInput;
}

export async function GetNotificationsAction(limit = 20) {
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 50);
  const scope = await getNotificationScope();
  const where = buildScopeWhere(scope);

  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: safeLimit,
      select: {
        id: true,
        type: true,
        title: true,
        message: true,
        href: true,
        data: true,
        createdAt: true,
        readAt: true,
      },
    }),
    prisma.notification.count({
      where: {
        ...where,
        readAt: null,
      },
    }),
  ]);

  return {
    notifications: notifications.map(serializeNotification),
    unreadCount,
  };
}

export async function GetUnreadNotificationsCountAction() {
  const scope = await getNotificationScope();
  const where = buildScopeWhere(scope);

  return prisma.notification.count({
    where: {
      ...where,
      readAt: null,
    },
  });
}

export async function MarkNotificationAsReadAction(notificationId: string) {
  const id = notificationId.trim();

  if (!id) {
    return { success: false, message: "الإشعار غير موجود" };
  }

  const scope = await getNotificationScope();
  const existing = await prisma.notification.findFirst({
    where: buildScopeWhere(scope, id),
    select: { id: true, readAt: true },
  });

  if (!existing) {
    return { success: false, message: "الإشعار غير موجود" };
  }

  if (!existing.readAt) {
    await prisma.notification.update({
      where: { id: existing.id },
      data: { readAt: new Date() },
    });
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/notifications");

  return { success: true };
}

export async function MarkAllNotificationsAsReadAction() {
  const scope = await getNotificationScope();
  const where = buildScopeWhere(scope);

  await prisma.notification.updateMany({
    where: {
      ...where,
      readAt: null,
    },
    data: {
      readAt: new Date(),
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/notifications");

  return { success: true };
}

export async function DeleteNotificationAction(notificationId: string) {
  const id = notificationId.trim();

  if (!id) {
    return { success: false, message: "الإشعار غير موجود" };
  }

  const scope = await getNotificationScope();
  const existing = await prisma.notification.findFirst({
    where: buildScopeWhere(scope, id, { includeTeam: false }),
    select: { id: true },
  });

  if (!existing) {
    const teamOnly = scope.team && (await prisma.notification.count({ where: buildScopeWhere(scope, id) })) > 0;
    return { success: false, message: teamOnly ? "إشعارات المتجر بيمسحها صاحب المتجر بس" : "الإشعار غير موجود" };
  }

  await prisma.notification.delete({ where: { id: existing.id } });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/notifications");

  return { success: true };
}

export async function DeleteReadNotificationsAction() {
  const scope = await getNotificationScope();
  const where = buildScopeWhere(scope, undefined, { includeTeam: false });

  await prisma.notification.deleteMany({
    where: {
      ...where,
      readAt: { not: null },
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/notifications");

  return { success: true };
}
