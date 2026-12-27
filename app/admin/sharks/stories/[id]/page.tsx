import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, ExternalLink, X } from "lucide-react";

import { requireAdminPage } from "@/lib/admin/page-guard";
import { prisma } from "@/lib/prisma";
import { StatusText } from "@/components/saas-page";
import { STORY_STATUS } from "@/lib/sharks/catalog";
import { parseVideoUrl } from "@/lib/sharks/video";
import { canApproveStory, canMoveStory, canPublishStory, hasValidConsent, manualStoryMoves, missingStoryContent } from "@/lib/sharks/workflow";
import { BackLink, Fields, Panel } from "../../../_components/admin-ui";
import { fmtDate, fmtDateTime } from "../../../_lib/format";
import { ConsentForm, RevokeConsentButton, StoryEditor, StoryWorkflow, VideoPublishSwitch } from "../../_components/story-controls";
import { tr, bilingual } from "@/lib/i18n/dashboard";

export default async function SharksStoryEditorPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const story = await prisma.sharksStory.findUnique({
    where: { id },
    include: { application: { select: { id: true, status: true, marketingOptIn: true, businessName: true } } },
  });
  if (!story) notFound();

  const people = await prisma.user.findMany({
    where: { id: { in: [story.consentRecordedById, story.approvedById].filter(Boolean) as string[] } },
    select: { id: true, name: true, email: true },
  });
  const nameOf = (uid: string | null) => people.find((p) => p.id === uid)?.name || people.find((p) => p.id === uid)?.email || "—";

  const consent = hasValidConsent(story);
  const approve = canApproveStory(story);
  const publish = canPublishStory(story, story.application.status);
  const missing = missingStoryContent(story);
  const moves = manualStoryMoves(story.status).filter((to) => canMoveStory(story, to).ok);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://casho.store";

  const checks = [
    { ok: story.application.status === "ACCEPTED", label: tr("الطلب مقبول") },
    { ok: consent, label: tr("موافقة البيزنس مسجلة وسارية") },
    { ok: missing.length === 0, label: missing.length ? tr("المحتوى ناقص: {0}", missing.join(tr("، "))) : tr("المحتوى الأساسي كامل") },
    { ok: !!story.approvedAt, label: story.approvedAt ? tr("اتعتمدت ({0})", nameOf(story.approvedById)) : tr("اعتماد داخلي") },
    { ok: story.status === "PUBLISHED", label: tr("منشورة") },
  ];

  return (
    <div className="space-y-6">
      <BackLink href="/admin/sharks/stories">{tr("كل القصص")}</BackLink>

      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-bold">{story.businessName}</h2>
            <StatusText tone={STORY_STATUS[story.status].tone}>{bilingual(STORY_STATUS[story.status])}</StatusText>
          </div>
          <p className="text-[15px] text-muted-foreground">
            <Link href={`/admin/sharks/${story.application.id}`} className="text-primary hover:underline">
              {tr("طلب {0}", story.application.businessName)}
            </Link>
            {story.publishedAt && story.status === "PUBLISHED" && tr(" · اتنشرت {0}", fmtDateTime(story.publishedAt))}
            {story.unpublishedAt && story.status !== "PUBLISHED" && tr(" · اتشالت {0}", fmtDateTime(story.unpublishedAt))}
          </p>
        </div>
        {story.status === "PUBLISHED" && (
          <a href={`${appUrl}/sharks/${story.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[15px] text-primary hover:underline">
            <ExternalLink className="size-4" />
            {tr("افتح الصفحة العامة")}
          </a>
        )}
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <Panel title={tr("مسار النشر")} description={tr("المقترح ← موافقة البيزنس ← الإنتاج ← مراجعة داخلية ← اعتماد ← نشر.")}>
            <ul className="mb-5 grid gap-2 text-[15px] sm:grid-cols-2">
              {checks.map((c) => (
                <li key={c.label} className="flex items-center gap-2">
                  {c.ok ? <Check className="size-4 text-(--sys-green)" aria-label={tr("تم")} /> : <X className="size-4 text-muted-foreground" aria-label={tr("لسه")} />}
                  <span className={c.ok ? undefined : "text-muted-foreground"}>{c.label}</span>
                </li>
              ))}
            </ul>
            <StoryWorkflow
              storyId={story.id}
              status={story.status}
              moves={moves}
              canApprove={approve.ok ? { ok: true } : { ok: false, reason: approve.reason }}
              canPublish={publish.ok ? { ok: true } : { ok: false, reason: publish.reason }}
            />
          </Panel>

          <Panel title={tr("المحتوى العام")} description={tr("كل اللي هنا بيظهر على الصفحة العامة بعد النشر. مفيش ملاحظات داخلية أو تقييمات بتتنشر.")}>
            <StoryEditor
              storyId={story.id}
              locked={story.status === "PUBLISHED"}
              approved={story.status === "APPROVED" || story.status === "UNPUBLISHED"}
              content={{
                slug: story.slug,
                title: story.title,
                businessName: story.businessName,
                industry: story.industry,
                summary: story.summary,
                intro: story.intro,
                challenge: story.challenge,
                whySelected: story.whySelected,
                supportProvided: story.supportProvided,
                outcomes: story.outcomes,
                founderQuote: story.founderQuote,
                founderName: story.founderName,
                coverImageUrl: story.coverImageUrl,
                logoUrl: story.logoUrl,
                videoUrl: story.videoUrl,
                videoPosterUrl: story.videoPosterUrl,
                showTrack: story.showTrack,
              }}
            />
          </Panel>
        </div>

        <aside className="space-y-6">
          <Panel title={tr("موافقة البيزنس على النشر")}>
            {consent ? (
              <div className="space-y-4">
                <Fields
                  rows={[
                    { label: tr("وافق"), value: story.consentGivenBy },
                    { label: tr("التاريخ"), value: fmtDate(story.consentGivenAt) },
                    { label: tr("الوسيلة"), value: story.consentMethod },
                    { label: tr("سجّلها"), value: nameOf(story.consentRecordedById) },
                  ]}
                />
                <p className="whitespace-pre-wrap rounded-md bg-muted px-3 py-2 text-[15px]">{story.consentScope}</p>
                <RevokeConsentButton storyId={story.id} published={story.status === "PUBLISHED"} />
              </div>
            ) : (
              <div className="space-y-3">
                {story.consentRevokedAt && <p className="text-[15px] text-muted-foreground">{tr("الموافقة اتسحبت {0}.", fmtDateTime(story.consentRevokedAt))}</p>}
                <p className="text-[13px] text-muted-foreground">
                  {story.application.marketingOptIn ? tr("التاجر قال وقت التقديم إنه مرحّب بالتواصل بخصوص النشر — لسه محتاج موافقة على القصة نفسها.") : tr("التاجر ماختارش التواصل بخصوص النشر وقت التقديم.")}
                </p>
                {story.status === "PROPOSED" || story.status === "AWAITING_CONSENT" ? (
                  <ConsentForm storyId={story.id} />
                ) : (
                  <p className="text-[15px] text-muted-foreground">{tr("رجّع القصة لـ «مقترحة» عشان تسجّل موافقة جديدة.")}</p>
                )}
              </div>
            )}
          </Panel>

          <Panel title={tr("الفيديو")} description={tr("نشر الفيديو منفصل عن نشر القصة.")}>
            {story.videoUrl ? (
              <VideoPublishSwitch
                storyId={story.id}
                published={story.videoPublished}
                disabledReason={!parseVideoUrl(story.videoUrl) ? tr("رابط الفيديو مش مدعوم") : !consent ? tr("محتاج موافقة سارية من البيزنس") : null}
              />
            ) : (
              <p className="text-[15px] text-muted-foreground">{tr("مفيش فيديو. ارفعه على YouTube أو Cloudinary وحط الرابط في المحتوى.")}</p>
            )}
          </Panel>
        </aside>
      </div>
    </div>
  );
}
