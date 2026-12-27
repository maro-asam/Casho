"use client";

import { useMemo, useState, useTransition, type ComponentType } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  Clock,
  CircleDollarSign,
  Inbox,
  MessageCircle,
  PackageCheck,
  ShoppingCart,
  Sparkles,
  Star,
  Trash2,
  Wrench,
} from "lucide-react";

import { appleButton, SegmentedButtons, Unavailable } from "@/components/saas-page";
import { cn } from "@/lib/utils";
import type { NotificationDTO } from "@/actions/notifications/notifications.actions";
import {
  DeleteNotificationAction,
  DeleteReadNotificationsAction,
  MarkAllNotificationsAsReadAction,
  MarkNotificationAsReadAction,
} from "@/actions/notifications/notifications.actions";
import DashboardSectionHeader from "@/app/(merchant)/_components/main/DashboardSectionHeader";
import { useDashboardAccess } from "@/app/(merchant)/_components/main/dashboard-access";
import { intlLocale, tdir, tr, trv } from "@/lib/i18n/dashboard";

type NotificationsPageClientProps = {
  initialNotifications: NotificationDTO[];
};

type Filter = "all" | "unread" | "read";

const notificationIcons: Partial<
  Record<NotificationDTO["type"], ComponentType<{ className?: string }>>
> = {
  NEW_ORDER: ShoppingCart,
  ORDER_STATUS_CHANGED: PackageCheck,
  TOPUP_REQUEST_CREATED: CircleDollarSign,
  TOPUP_APPROVED: CircleDollarSign,
  TOPUP_REJECTED: CircleDollarSign,
  SERVICE_REQUEST_CREATED: Wrench,
  SERVICE_REQUEST_UPDATED: Wrench,
  SUPPORT_REQUEST_CREATED: MessageCircle,
  POWERED_BY_APPROVED: Sparkles,
  POWERED_BY_REJECTED: Sparkles,
  SUBSCRIPTION_EXPIRING: Bell,
  SUBSCRIPTION_EXPIRED: Bell,
  STORE_ACTIVATED: Sparkles,
  STORE_PAST_DUE: Bell,
  SYSTEM: Bell,
  LOW_STOCK: AlertTriangle,
  OUT_OF_STOCK: AlertTriangle,
  SHIFT_OPENED: Clock,
  SHIFT_CLOSED: Clock,
  REVIEW_SUBMITTED: Star,
};

const notificationIconColors: Partial<Record<NotificationDTO["type"], string>> = {
  NEW_ORDER: "bg-primary/10 text-primary",
  ORDER_STATUS_CHANGED: "bg-(--sys-indigo)/10 text-(--sys-indigo)",
  TOPUP_APPROVED: "bg-(--sys-green)/10 text-(--sys-green)",
  TOPUP_REJECTED: "bg-(--sys-red)/10 text-(--sys-red)",
  TOPUP_REQUEST_CREATED: "bg-(--sys-orange)/10 text-(--sys-orange)",
  SERVICE_REQUEST_CREATED: "bg-(--sys-indigo)/10 text-(--sys-indigo)",
  SERVICE_REQUEST_UPDATED: "bg-(--sys-indigo)/10 text-(--sys-indigo)",
  SUPPORT_REQUEST_CREATED: "bg-(--sys-teal)/10 text-(--sys-teal)",
  STORE_ACTIVATED: "bg-(--sys-green)/10 text-(--sys-green)",
  STORE_PAST_DUE: "bg-(--sys-red)/10 text-(--sys-red)",
  SUBSCRIPTION_EXPIRING: "bg-(--sys-orange)/10 text-(--sys-orange)",
  SUBSCRIPTION_EXPIRED: "bg-(--sys-red)/10 text-(--sys-red)",
  POWERED_BY_APPROVED: "bg-(--sys-green)/10 text-(--sys-green)",
  POWERED_BY_REJECTED: "bg-(--sys-red)/10 text-(--sys-red)",
  SYSTEM: "bg-muted text-muted-foreground",
  LOW_STOCK: "bg-(--sys-orange)/10 text-(--sys-orange)",
  OUT_OF_STOCK: "bg-(--sys-red)/10 text-(--sys-red)",
  SHIFT_OPENED: "bg-(--sys-green)/10 text-(--sys-green)",
  SHIFT_CLOSED: "bg-muted text-muted-foreground",
  REVIEW_SUBMITTED: "bg-(--sys-orange)/10 text-(--sys-orange)",
};

function formatDate(dateIso: string) {
  return new Intl.DateTimeFormat(intlLocale(), {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(dateIso));
}

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", get label() { return tr("الكل"); } },
  { key: "unread", get label() { return tr("غير مقروء"); } },
  { key: "read", get label() { return tr("مقروء"); } },
];

export default function NotificationsPageClient({
  initialNotifications,
}: NotificationsPageClientProps) {
  const router = useRouter();
  const [notifications, setNotifications] = useState(initialNotifications);
  const [filter, setFilter] = useState<Filter>("all");
  const [isPending, startTransition] = useTransition();
  // The store's notifications are one inbox for the team: members read them, the owner deletes them.
  const access = useDashboardAccess();
  const canDelete = !access || access.isOwner;

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.readAt).length,
    [notifications],
  );

  const visibleNotifications = useMemo(() => {
    if (filter === "unread") return notifications.filter((n) => !n.readAt);
    if (filter === "read") return notifications.filter((n) => n.readAt);
    return notifications;
  }, [filter, notifications]);

  function markOneAsRead(id: string) {
    const now = new Date().toISOString();
    setNotifications((cur) =>
      cur.map((n) => (n.id === id && !n.readAt ? { ...n, readAt: now } : n)),
    );
    startTransition(() => { void MarkNotificationAsReadAction(id); });
  }

  function openNotification(notification: NotificationDTO) {
    if (!notification.readAt) markOneAsRead(notification.id);
    if (notification.href) router.push(notification.href);
  }

  function markAllAsRead() {
    const now = new Date().toISOString();
    setNotifications((cur) =>
      cur.map((n) => ({ ...n, readAt: n.readAt ?? now })),
    );
    startTransition(() => { void MarkAllNotificationsAsReadAction(); });
  }

  function deleteNotification(id: string) {
    setNotifications((cur) => cur.filter((n) => n.id !== id));
    startTransition(() => { void DeleteNotificationAction(id); });
  }

  function deleteReadNotifications() {
    setNotifications((cur) => cur.filter((n) => !n.readAt));
    startTransition(() => { void DeleteReadNotificationsAction(); });
  }

  return (
    <div className="space-y-6" dir={tdir()}>
      <DashboardSectionHeader
        title={tr("الإشعارات")}
        description={tr("متابعة الطلبات الجديدة، تحديثات الرصيد، وكل ما يخص متجرك.")}
        badge={unreadCount > 0 ? unreadCount : undefined}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedButtons
          label={tr("الإشعارات")}
          role="tablist"
          value={filter}
          onChange={setFilter}
          className="self-start"
          options={FILTERS.map(({ key, label }) => {
            const count = key === "all" ? notifications.length : key === "unread" ? unreadCount : notifications.length - unreadCount;
            return [
              key,
              <>
                {label}
                <span className="text-muted-foreground tabular-nums">{count}</span>
              </>,
            ] as const;
          })}
        />

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={cn(appleButton.gray, "h-9")} disabled={unreadCount === 0 || isPending} onClick={markAllAsRead}>
            <CheckCheck className="size-4" />
            {tr("تعليم الكل كمقروء")}
          </button>
          {canDelete && (
            <button
              type="button"
              className={appleButton.destructive}
              disabled={notifications.every((n) => !n.readAt) || isPending}
              onClick={deleteReadNotifications}
            >
              <Trash2 className="size-4" />
              {tr("حذف المقروء")}
            </button>
          )}
        </div>
      </div>

      <section className="apple-card overflow-hidden">
        {visibleNotifications.length === 0 ? (
          <Unavailable
            icon={Inbox}
            title={tr("مفيش إشعارات هنا")}
            description={tr("لما يحصل نشاط جديد في المتجر، الإشعارات هتظهر هنا تلقائيًا.")}
          />
        ) : (
          <div className="apple-rows [--row-inset:68px]">
            {visibleNotifications.map((notification) => {
              const Icon = notificationIcons[notification.type] ?? Bell;
              const iconColor =
                notificationIconColors[notification.type] ??
                "bg-muted text-muted-foreground";
              const unread = !notification.readAt;

              return (
                <div key={notification.id} className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/50 sm:px-5">
                  <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", iconColor)}>
                    <Icon className="size-[18px]" />
                  </span>

                  <button type="button" className="min-w-0 flex-1 text-start" onClick={() => openNotification(notification)}>
                    <span className="flex items-center gap-2 text-[15px] leading-5">
                      <span className={cn("min-w-0", unread && "font-semibold")}>{trv(notification.title)}</span>
                      {unread && <span className="size-2 shrink-0 rounded-full bg-primary" aria-label={tr("جديد")} />}
                    </span>
                    <span className="mt-0.5 block text-[15px] leading-[21px] text-muted-foreground">{trv(notification.message)}</span>
                    <span className="mt-1 block text-[13px] text-muted-foreground">{formatDate(notification.createdAt)}</span>
                  </button>

                  <div className="flex shrink-0 items-center gap-1">
                    {unread && (
                      <button
                        type="button"
                        className={cn(appleButton.plain, "mx-0 text-[13px]")}
                        onClick={() => markOneAsRead(notification.id)}
                      >
                        {tr("مقروء")}
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        aria-label={tr("حذف")}
                        className="apple-press grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-(--sys-red)/10 hover:text-(--sys-red) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onClick={() => deleteNotification(notification.id)}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
