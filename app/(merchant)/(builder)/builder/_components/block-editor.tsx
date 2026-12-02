"use client";

// The Studio editor for one home block: an image or a banner the merchant
// placed between sections (lib/home-blocks). Autosaves to the draft.

import { useState } from "react";
import Link from "next/link";
import { Link2 } from "lucide-react";

import { UpdateHomeBlockAction } from "@/actions/settings/theme.actions";
import { ProductPicker } from "@/app/(merchant)/dashboard/banners/_components/product-picker";
import { SegmentedButtons } from "@/components/saas-page";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { BANNER_CTA_MAX, BANNER_LINK_TYPES, BANNER_PAGES, BANNER_SUBTITLE_MAX, BANNER_TITLE_MAX, type BannerPageKey } from "@/lib/banners/banner-link";
import { BLOCK_ALT_MAX, blockUrlLooksWrong } from "@/lib/home-blocks/blocks";
import type { HomeBlock, HomeBlockLink, HomeBlockLinkType } from "@/types/store-theme.types";
import { tdir, tr, trv } from "@/lib/i18n/dashboard";
import { useBuilder } from "./BuilderContext";
import { AlignControl, ImageInput } from "./section-editors";
import { Field, Group, Row, useAutosave } from "./studio-ui";

const inputSm = "h-10! px-3 text-[15px]";
const LINK_ORDER: HomeBlockLinkType[] = ["NONE", "PRODUCTS", "CATEGORY", "PRODUCT", "FEATURED", "SEARCH", "PAGE", "WHATSAPP", "URL"];

export function HomeBlockEditor({ id, block }: { id: string; block: HomeBlock }) {
  const { storeId, save } = useBuilder();
  const [value, setValue] = useState<HomeBlock>(block);
  useAutosave(value, (v) => save(() => UpdateHomeBlockAction({ storeId, id, block: v, target: "draft" })), 900);
  const set = (patch: Partial<HomeBlock>) => setValue((v) => ({ ...v, ...patch }));

  function setKind(kind: HomeBlock["kind"]) {
    // A banner always has a button, so it always goes somewhere.
    const link = kind === "banner" && (!value.link || value.link.type === "NONE") ? { type: "PRODUCTS" as const } : value.link;
    set({ kind, link });
  }

  return (
    <>
      <Group footer={value.kind === "image" ? tr("الصورة بتظهر كاملة بشكلها، من غير قص — صمّمها في كانفا أو أي برنامج وارفعها.") : tr("صورة وعليها عنوان وزرار، بشكل الثيم بتاعك.")}>
        <Row label={tr("النوع")}>
          <SegmentedButtons
            label={tr("النوع")}
            value={value.kind}
            onChange={setKind}
            options={[
              ["image", tr("صورة بس")],
              ["banner", tr("صورة عليها كلام")],
            ]}
          />
        </Row>
      </Group>

      {value.kind === "image" ? (
        <>
          <Group>
            <ImageInput label={tr("الصورة")} value={value.image ?? ""} onChange={(image, ratio) => set({ image: image || undefined, ratio: image ? ratio : undefined })} />
            <ImageInput
              label={tr("صورة للموبايل (اختياري)")}
              hint={tr("لو الصورة عريضة وفيها كلام، ارفع نسخة طولية عشان تتقري على الموبايل.")}
              value={value.mobileImage ?? ""}
              onChange={(mobileImage, mobileRatio) => set({ mobileImage: mobileImage || undefined, mobileRatio: mobileImage ? mobileRatio : undefined })}
            />
          </Group>
          <Group title={tr("الشكل")}>
            <Row label={tr("العرض")}>
              <SegmentedButtons
                label={tr("العرض")}
                value={value.width ?? "full"}
                onChange={(width) => set({ width })}
                options={[
                  ["full", tr("الشاشة كلها")],
                  ["contained", tr("جوه الهوامش")],
                ]}
              />
            </Row>
            <Field label={tr("وصف الصورة")} hint={tr("بيقراه جوجل وقارئ الشاشة — مثال: خصم ٣٠٪ على الفساتين.")}>
              <Input value={value.alt ?? ""} maxLength={BLOCK_ALT_MAX} onChange={(e) => set({ alt: e.target.value })} className={inputSm} />
            </Field>
          </Group>
          <Group title={tr("لما العميل يدوس على الصورة")}>
            <LinkEditor value={value.link} onChange={(link) => set({ link })} allowNone />
          </Group>
        </>
      ) : (
        <>
          <Group>
            <ImageInput label={tr("صورة الخلفية")} value={value.image ?? ""} onChange={(image, ratio) => set({ image: image || undefined, ratio: image ? ratio : undefined })} />
            <Field label={tr("العنوان")}>
              <Input value={value.headline ?? ""} maxLength={BANNER_TITLE_MAX} onChange={(e) => set({ headline: e.target.value })} className={inputSm} />
            </Field>
            <Field label={tr("الوصف")}>
              <Input value={value.subheadline ?? ""} maxLength={BANNER_SUBTITLE_MAX} onChange={(e) => set({ subheadline: e.target.value })} className={inputSm} />
            </Field>
          </Group>
          <Group title={tr("الزرار")}>
            <Field label={tr("النص")}>
              <Input
                value={value.buttonText ?? ""}
                maxLength={BANNER_CTA_MAX}
                placeholder={tr("تسوّق دلوقتي")}
                onChange={(e) => set({ buttonText: e.target.value })}
                className={inputSm}
              />
            </Field>
            <LinkEditor value={value.link} onChange={(link) => set({ link })} />
          </Group>
          <Group title={tr("الشكل")}>
            <Row label={tr("المحاذاة")}>
              <AlignControl value={value.textAlign ?? "center"} onChange={(textAlign) => set({ textAlign })} />
            </Row>
            <Row label={tr("تغميق الصورة")} value={<span className="tabular-nums">{tr("{0}٪", value.overlayOpacity ?? 40)}</span>} />
            <div className="px-4 pb-3">
              <Slider
                min={0}
                max={90}
                step={5}
                value={[value.overlayOpacity ?? 40]}
                onValueChange={([overlayOpacity]) => set({ overlayOpacity })}
                aria-label={tr("تغميق الصورة")}
              />
            </div>
          </Group>
        </>
      )}
    </>
  );
}

// ─── Destination ──────────────────────────────────────────────────────────────

function LinkEditor({ value, onChange, allowNone = false }: { value: HomeBlockLink | undefined; onChange: (link: HomeBlockLink) => void; allowNone?: boolean }) {
  const { storeId, categoryOptions, whatsappFallback } = useBuilder();
  const link: HomeBlockLink = value ?? { type: allowNone ? "NONE" : "PRODUCTS" };
  const types = LINK_ORDER.filter((t) => allowNone || t !== "NONE");

  return (
    <>
      <Field label={tr("بيودّي على")}>
        <Select dir={tdir()} value={link.type} onValueChange={(type) => onChange({ type: type as HomeBlockLinkType, ...(type === "PAGE" ? { value: "categories" } : {}) })}>
          <SelectTrigger className="h-10!">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {types.map((type) => (
              <SelectItem key={type} value={type}>
                {trv(BANNER_LINK_TYPES[type].label)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      {link.type === "CATEGORY" &&
        (categoryOptions.length === 0 ? (
          <Hint text={tr("لسه مفيش أقسام في متجرك.")} href="/categories" action={tr("ضيف قسم")} />
        ) : (
          <Field label={tr("القسم")}>
            <Select dir={tdir()} value={link.categoryId ?? ""} onValueChange={(categoryId) => onChange({ type: "CATEGORY", categoryId })}>
              <SelectTrigger className="h-10!">
                <SelectValue placeholder={tr("اختار القسم")} />
              </SelectTrigger>
              <SelectContent>
                {categoryOptions.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        ))}

      {link.type === "PRODUCT" && (
        <Field label={tr("المنتج")}>
          <ProductPicker
            storeId={storeId}
            value={link.productId ? { id: link.productId, name: link.label ?? tr("منتج"), slug: "", image: link.thumb ?? "data:image/gif;base64,R0lGODlhAQABAAAAACw=", isActive: true } : null}
            onChange={(p) => onChange(p ? { type: "PRODUCT", productId: p.id, label: p.name, thumb: p.image } : { type: "PRODUCT" })}
            invalid={false}
          />
        </Field>
      )}

      {link.type === "SEARCH" && (
        <Field label={tr("كلمة البحث")} hint={tr("هيفتح كل المنتجات اللي فيها الكلمة دي.")}>
          <Input value={link.value ?? ""} maxLength={200} onChange={(e) => onChange({ type: "SEARCH", value: e.target.value })} placeholder={tr("مثال: صيفي")} className={inputSm} />
        </Field>
      )}

      {link.type === "PAGE" && (
        <Field label={tr("الصفحة")}>
          <Select dir={tdir()} value={link.value ?? "categories"} onValueChange={(v) => onChange({ type: "PAGE", value: v })}>
            <SelectTrigger className="h-10!">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(BANNER_PAGES) as BannerPageKey[]).map((key) => (
                <SelectItem key={key} value={key}>
                  {trv(BANNER_PAGES[key].label)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}

      {link.type === "WHATSAPP" && (
        <>
          {!whatsappFallback && <Hint text={tr("مفيش رقم واتساب في إعدادات متجرك — هيودّي على المنتجات لحد ما تضيفه.")} href="/settings" action={tr("ضيف الرقم")} />}
          <Field label={tr("الرسالة الجاهزة")}>
            <Textarea
              value={link.value ?? ""}
              maxLength={300}
              rows={2}
              onChange={(e) => onChange({ type: "WHATSAPP", value: e.target.value })}
              placeholder={tr("مثال: عايز أعرف تفاصيل عرض الصيف")}
              className="resize-none px-3 py-2"
            />
          </Field>
        </>
      )}

      {link.type === "URL" && (
        <>
          <Field
            label={tr("الرابط")}
            error={blockUrlLooksWrong(link.value) ? tr("اكتب رابط يبدأ بـ https:// أو مسار في متجرك يبدأ بـ /") : null}
          >
            <div className="relative">
              <Link2 className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted-foreground" />
              <Input
                dir="ltr"
                value={link.value ?? ""}
                maxLength={500}
                onChange={(e) => onChange({ ...link, type: "URL", value: e.target.value })}
                placeholder={tr("https://… أو /products?sort=price-asc")}
                className={`${inputSm} ps-9`}
              />
            </div>
          </Field>
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 px-4 py-2 text-[15px]">
            {tr("افتح الرابط في تبويب جديد")}
            <Switch checked={Boolean(link.newTab)} onCheckedChange={(newTab) => onChange({ ...link, type: "URL", newTab })} />
          </label>
        </>
      )}
    </>
  );
}

function Hint({ text, href, action }: { text: string; href: string; action: string }) {
  return (
    <div className="mx-4 my-2 flex items-center justify-between gap-3 rounded-xl bg-(--sys-orange)/12 px-3.5 py-2.5 text-[13px] leading-5">
      <span className="text-foreground/85">{text}</span>
      <Link href={href} className="shrink-0 text-primary hover:underline">
        {action}
      </Link>
    </div>
  );
}
