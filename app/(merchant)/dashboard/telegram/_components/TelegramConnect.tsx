"use client";

import { useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { Send, CheckCircle2, Link2Off, RefreshCw, Copy, ExternalLink, Bell, Check } from "lucide-react";
import { appleButton, Card, StatusText, Unavailable } from "@/components/saas-page";
import { cn } from "@/lib/utils";
import { GenerateLinkTokenAction, UnlinkTelegramAction } from "@/actions/store/telegram.actions";
import { tr, trv } from "@/lib/i18n/dashboard";

const BOT_USERNAME = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "cashomarobot";

type Props = {
  linked: boolean;
  chatId: string | null;
  linkToken: string | null;
};

export default function TelegramConnect({ linked, chatId, linkToken }: Props) {
  const [isPending, startTransition] = useTransition();
  const [currentToken, setCurrentToken] = useState(linkToken);
  const [isLinked, setIsLinked] = useState(linked);

  function handleGenerate() {
    startTransition(async () => {
      const res = await GenerateLinkTokenAction();
      if (res.success && res.token) {
        setCurrentToken(res.token);
        toast.success(tr("تم توليد رمز ربط جديد"));
      }
    });
  }

  function handleUnlink() {
    startTransition(async () => {
      const res = await UnlinkTelegramAction();
      if (res.success) {
        setIsLinked(false);
        setCurrentToken(null);
        toast.success(trv(res.message));
      }
    });
  }

  function copyToken() {
    if (!currentToken) return;
    navigator.clipboard.writeText(currentToken);
    toast.success(tr("تم نسخ الرمز"));
  }

  const botLink = `https://t.me/${BOT_USERNAME}?start=${currentToken ?? ""}`;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <section className="apple-card flex flex-wrap items-center gap-4 p-5">
          <span className="grid size-12 shrink-0 place-items-center rounded-[14px] bg-[#229ED9] text-white">
            <Send className="size-6" strokeWidth={1.9} />
          </span>
          <div className="min-w-0 flex-1 space-y-0.5">
            <h2 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[17px] leading-[22px] font-semibold">
              {tr("ربط تيليجرام")}
              <StatusText tone={isLinked ? "success" : "neutral"}>{isLinked ? tr("مرتبط") : tr("غير مرتبط")}</StatusText>
            </h2>
            <p className="text-[13px] leading-[18px] text-muted-foreground">
              {isLinked
                ? tr("بيجيلك إشعار فوري على تيليجرام عند كل طلب جديد")
                : tr("اربط حساب تيليجرام وخليك أول ما تعرف بأي طلب جديد")}
            </p>
            {isLinked && chatId && (
              <p className="text-[13px] text-muted-foreground" dir="ltr">
                Chat ID: <span className="font-mono text-foreground">{chatId}</span>
              </p>
            )}
          </div>
          {isLinked && (
            <button type="button" className={appleButton.destructive} onClick={handleUnlink} disabled={isPending}>
              <Link2Off className="size-4" />
              {tr("إلغاء الربط")}
            </button>
          )}
        </section>

        {isLinked ? (
          <section className="apple-card">
            <Unavailable
              icon={CheckCircle2}
              title={tr("حسابك مرتبط بنجاح!")}
              description={tr("هتوصلك رسالة على تيليجرام فور وصول أي طلب جديد")}
            />
          </section>
        ) : (
          <Card title={tr("خطوات الربط")} subtitle={tr("اتبع الخطوات دي وهتبقى مرتبط في أقل من دقيقة")}>
            <ol className="apple-rows pb-2 [--row-inset:60px]">
              <Step num={1} done={!!currentToken} title={tr("ولّد رمز الربط")} note={tr("رمز مؤقت بيربط حسابك بالمتجر")}>
                <button type="button" className={appleButton.tinted} onClick={handleGenerate} disabled={isPending}>
                  <RefreshCw className={cn("size-4", isPending && "animate-spin")} />
                  {currentToken ? tr("توليد رمز جديد") : tr("توليد رمز")}
                </button>
              </Step>
              <Step num={2} off={!currentToken} title={tr("انسخ الرمز")} note={tr("هتحتاجه في المحادثة مع البوت")}>
                {currentToken && (
                  <div className="flex items-center gap-2 rounded-[12px] bg-(--fill-3) ps-4 pe-1.5" dir="ltr">
                    <span className="min-w-0 flex-1 truncate py-2.5 font-mono text-[17px] font-semibold tracking-[0.2em] select-all">{currentToken}</span>
                    <button type="button" className={cn(appleButton.plain, "mx-0")} onClick={copyToken} aria-label={tr("نسخ")}>
                      <Copy className="size-4" />
                    </button>
                  </div>
                )}
              </Step>
              <Step num={3} off={!currentToken} title={tr("افتح البوت وابدأ المحادثة")} note={tr("اضغط الزرار وأرسل الرمز للبوت")}>
                {currentToken && (
                  <>
                    <a href={botLink} target="_blank" rel="noreferrer" className={cn(appleButton.filled, "h-9 px-4")}>
                      <ExternalLink className="size-4" />
                      {tr("افتح @{0}", BOT_USERNAME)}
                    </a>
                    <p className="text-[13px] text-muted-foreground">
                      {tr("أو ابعت")}{" "}
                      <code className="rounded-[6px] bg-muted px-1.5 py-0.5 font-mono text-[12px]" dir="ltr">
                        /start {currentToken}
                      </code>{" "}
                      {tr("للبوت مباشرة")}
                    </p>
                  </>
                )}
              </Step>
            </ol>
          </Card>
        )}
      </div>

      <Card title={tr("إشعارات فورية")} icon={Bell}>
        <div className="space-y-4 px-5 pb-5">
          <div>
            <p className="text-[15px]">{tr("طلب جديد")}</p>
            <p className="text-[13px] leading-[18px] text-muted-foreground">{tr("الاسم · الهاتف · العنوان · المبلغ · الدفع")}</p>
          </div>
          <p className="border-t-[0.5px] border-border pt-4 text-[13px] leading-[18px] text-muted-foreground">
            {tr("تأكد إن البوت")} <span className="font-medium text-foreground">@{BOT_USERNAME}</span> {tr("مش محظور في حسابك عشان تصلك الرسائل.")}
          </p>
        </div>
      </Card>
    </div>
  );
}

function Step({
  num,
  title,
  note,
  done,
  off,
  children,
}: {
  num: number;
  title: string;
  note: string;
  done?: boolean;
  /** Not reachable yet. */
  off?: boolean;
  children?: ReactNode;
}) {
  return (
    <li className={cn("flex gap-3 px-5 py-4 transition-opacity", off && "opacity-40")}>
      <span
        className={cn(
          "grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-semibold",
          done ? "bg-(--sys-green) text-white" : "bg-primary/10 text-primary",
        )}
      >
        {done ? <Check className="size-4" strokeWidth={2.6} /> : num}
      </span>
      <div className="min-w-0 flex-1 space-y-3">
        <div>
          <p className="text-[15px] font-semibold">{title}</p>
          <p className="text-[13px] text-muted-foreground">{note}</p>
        </div>
        {children}
      </div>
    </li>
  );
}
