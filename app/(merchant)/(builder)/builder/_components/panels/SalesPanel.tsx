"use client";

import { useState } from "react";
import { MessageCircle, ShoppingBag, Sparkles } from "lucide-react";
import { useBuilder } from "../BuilderContext";
import { Group, NavRow, PanelBody } from "../studio-ui";
import { lazyIntl, tr } from "@/lib/i18n/dashboard";

const nf = lazyIntl.number();

/** «البيع»: the tools that sell, live on the store as soon as they're saved. */
export default function SalesPanel() {
  const { navigate, popups, conversion, whatsappFallback } = useBuilder();
  const [now] = useState(() => Date.now());
  const livePopups = popups.filter(
    (p) => p.isActive && (!p.startsAt || new Date(p.startsAt).getTime() <= now) && (!p.endsAt || new Date(p.endsAt).getTime() > now),
  ).length;
  const whatsappOn = conversion.whatsapp.enabled && Boolean(conversion.whatsapp.phone || whatsappFallback);
  const onOff = (on: boolean) => (on ? tr("شغّال") : tr("مقفول"));

  return (
    <PanelBody>
      <p className="-mt-1 px-1 text-[13px] leading-[18px] text-muted-foreground">
        {tr("أدوات بتساعد الزوار يشتروا. بتشتغل على متجرك فورًا — مش بتستنى النشر.")}
      </p>
      <Group>
        <NavRow
          icon={Sparkles}
          tint="bg-(--sys-red)"
          label={tr("النوافذ المنبثقة")}
          description={tr("خصم للزيارة الأولى، عرض، أو جمع أرقام")}
          value={livePopups ? tr("{0} شغّالة", nf.format(livePopups)) : tr("مقفولة")}
          onClick={() => navigate("popups")}
        />
        <NavRow
          icon={MessageCircle}
          tint="bg-[#25D366]"
          label={tr("زر واتساب")}
          description={tr("زرار عايم يكلّمك منه العميل")}
          value={onOff(whatsappOn)}
          onClick={() => navigate("whatsapp")}
        />
        <NavRow
          icon={ShoppingBag}
          tint="bg-(--sys-orange)"
          label={tr("إشعارات الشراء")}
          description={tr("«فلان اشترى …» من طلباتك الحقيقية")}
          value={onOff(conversion.purchaseToasts.enabled)}
          onClick={() => navigate("social-proof")}
        />
      </Group>
    </PanelBody>
  );
}
