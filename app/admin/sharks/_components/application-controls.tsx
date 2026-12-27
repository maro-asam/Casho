"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import type { SharksApplicationStatus } from "@prisma/client";

import {
  addSharksNoteAction,
  addSharksProgressNoteAction,
  createSharksStoryAction,
  recordSharksInterviewAction,
  saveSharksEvaluationAction,
  setSharksApplicationStatusAction,
} from "@/actions/admin/sharks.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { APPLICATION_STATUS, RUBRIC, type RubricKey } from "@/lib/sharks/catalog";
import { FieldError, useSharksAction } from "./use-sharks-action";
import { tr, tdir, bilingual } from "@/lib/i18n/dashboard";

/* ── Status ──────────────────────────────────────────────────────────────── */

const DECISIONS: SharksApplicationStatus[] = ["ACCEPTED", "WAITLISTED", "REJECTED"];

/** One button per allowed next status; each opens a dialog with the applicant-visible message. */
export function StatusControls({ applicationId, next }: { applicationId: string; next: SharksApplicationStatus[] }) {
  const [target, setTarget] = useState<SharksApplicationStatus | null>(null);
  const [message, setMessage] = useState("");
  const { run, pending, errors } = useSharksAction(setSharksApplicationStatusAction, () => {
    setTarget(null);
    setMessage("");
  });

  if (next.length === 0) return <p className="text-[15px] text-muted-foreground">{tr("مفيش انتقالات متاحة من الحالة دي.")}</p>;
  const needsMessage = target === "INFO_REQUESTED";

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {next.map((s) => (
          <Button key={s} type="button" size="sm" variant={s === "ACCEPTED" ? "default" : s === "REJECTED" ? "outline" : "secondary"} onClick={() => setTarget(s)}>
            {s === "INFO_REQUESTED" ? tr("اطلب معلومات") : bilingual(APPLICATION_STATUS[s])}
          </Button>
        ))}
      </div>
      <Dialog open={!!target} onOpenChange={(o) => !pending && !o && setTarget(null)}>
        <DialogContent dir={tdir()}>
          {target && (
            <>
              <DialogHeader>
                <DialogTitle>{needsMessage ? tr("اطلب معلومات من التاجر") : tr("تحويل الطلب لـ «{0}»", bilingual(APPLICATION_STATUS[target]))}</DialogTitle>
                <DialogDescription>
                  {DECISIONS.includes(target)
                    ? tr("ده قرار — هيتسجل باسمك ووقته، والتاجر هيوصله إشعار. القبول مش بيعمل أي التزام مالي، ولا بينشر أي حاجة.")
                    : tr("التاجر هيوصله إشعار بالحالة الجديدة.")}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2">
                <Label htmlFor="status-message">{needsMessage ? tr("السؤال (هيظهر للتاجر)") : tr("رسالة للتاجر (اختياري — هتظهر له)")}</Label>
                <Textarea id="status-message" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={2000} />
                <FieldError message={errors.message} />
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setTarget(null)} disabled={pending}>
                  {tr("رجوع")}
                </Button>
                <Button onClick={() => run({ applicationId, status: target, message })} disabled={pending || (needsMessage && message.trim().length < 2)}>
                  {pending && <Loader2 className="size-4 animate-spin" />}
                  {tr("تأكيد")}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

/* ── Evaluation ──────────────────────────────────────────────────────────── */

export function EvaluationForm({ applicationId, initial }: { applicationId: string; initial: (Record<RubricKey, number> & { notes: string | null }) | null }) {
  const [scores, setScores] = useState<Record<string, string>>(() => Object.fromEntries(RUBRIC.map((c) => [c.key, initial ? String(initial[c.key]) : ""])));
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const { run, pending, errors } = useSharksAction(saveSharksEvaluationAction);
  const total = RUBRIC.reduce((s, c) => s + (Number(scores[c.key]) || 0), 0);

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        run({ applicationId, ...scores, notes });
      }}
    >
      {RUBRIC.map((c) => (
        <div key={c.key} className="grid grid-cols-[1fr_auto] items-center gap-3">
          <Label htmlFor={`score-${c.key}`} className="text-[15px] font-normal leading-snug">
            {bilingual(c)}
          </Label>
          <div className="flex items-center gap-1.5">
            <Input
              id={`score-${c.key}`}
              type="number"
              inputMode="numeric"
              min={0}
              max={c.max}
              value={scores[c.key]}
              onChange={(e) => setScores((s) => ({ ...s, [c.key]: e.target.value }))}
              className="h-9 w-16 text-center tabular-nums"
              aria-invalid={errors[c.key] ? true : undefined}
            />
            <span className="w-8 text-[13px] text-muted-foreground tabular-nums">/ {c.max}</span>
          </div>
          {errors[c.key] && <FieldError message={errors[c.key]} />}
        </div>
      ))}
      <div className="flex items-center justify-between border-t border-border pt-3 text-[15px]">
        <span className="text-muted-foreground">{tr("الإجمالي")}</span>
        <span className="text-lg font-bold tabular-nums">{total} / 100</span>
      </div>
      <Textarea placeholder={tr("ملاحظات التقييم (داخلية)")} aria-label={tr("ملاحظات التقييم")} rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
      <p className="text-[13px] text-muted-foreground">{tr("التقييم أداة مساعدة للفريق، مش قرار تلقائي. التاجر مش بيشوفه.")}</p>
      <Button type="submit" size="sm" disabled={pending} className="w-full">
        {pending && <Loader2 className="size-4 animate-spin" />}
        {initial ? tr("حدّث تقييمك") : tr("سجّل تقييمك")}
      </Button>
    </form>
  );
}

/* ── Interview ───────────────────────────────────────────────────────────── */

function toLocalInput(d: Date | null) {
  if (!d) return "";
  const off = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - off).toISOString().slice(0, 16);
}

export function InterviewForm({ applicationId, at, location }: { applicationId: string; at: Date | null; location: string | null }) {
  const [when, setWhen] = useState(toLocalInput(at));
  const [where, setWhere] = useState(location ?? "");
  const [notes, setNotes] = useState("");
  const { run, pending, errors } = useSharksAction(recordSharksInterviewAction, () => setNotes(""));

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        run({ applicationId, interviewAt: when ? new Date(when).toISOString() : "", interviewLocation: where, notes });
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="iv-at">{tr("الميعاد")}</Label>
        <Input id="iv-at" type="datetime-local" dir="ltr" value={when} onChange={(e) => setWhen(e.target.value)} />
        <FieldError message={errors.interviewAt} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="iv-where">{tr("المكان أو الوسيلة")}</Label>
        <Input id="iv-where" placeholder={tr("مكالمة واتساب، Google Meet…")} value={where} onChange={(e) => setWhere(e.target.value)} />
      </div>
      <Textarea placeholder={tr("ملاحظات المقابلة (داخلية)")} aria-label={tr("ملاحظات المقابلة")} rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
      <Button type="submit" size="sm" variant="secondary" disabled={pending} className="w-full">
        {pending && <Loader2 className="size-4 animate-spin" />}
        {tr("سجّل المقابلة")}
      </Button>
    </form>
  );
}

/* ── Notes ───────────────────────────────────────────────────────────────── */

export function NoteForm({ applicationId, kind = "note" }: { applicationId: string; kind?: "note" | "progress" }) {
  const [message, setMessage] = useState("");
  const { run, pending, errors } = useSharksAction(kind === "note" ? addSharksNoteAction : addSharksProgressNoteAction, () => setMessage(""));
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        run({ applicationId, message });
      }}
    >
      <Textarea
        aria-label={kind === "note" ? tr("ملاحظة داخلية") : tr("تحديث على التنفيذ")}
        placeholder={kind === "note" ? tr("ملاحظة داخلية — التاجر مش بيشوفها") : tr("اتعمل إيه؟ إيه اللي جاي؟")}
        rows={3}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      />
      <FieldError message={errors.message} />
      <Button type="submit" size="sm" variant="secondary" disabled={pending || message.trim().length < 2}>
        {pending && <Loader2 className="size-4 animate-spin" />}
        {kind === "note" ? tr("أضف ملاحظة") : tr("سجّل التحديث")}
      </Button>
    </form>
  );
}

export function CreateStoryButton({ applicationId }: { applicationId: string }) {
  const { run, pending } = useSharksAction(createSharksStoryAction, (res) => {
    if (res.id) window.location.assign(`/admin/sharks/stories/${res.id}`);
  });
  return (
    <Button type="button" size="sm" variant="secondary" disabled={pending} onClick={() => run({ applicationId })}>
      {pending && <Loader2 className="size-4 animate-spin" />}
      {tr("اقترح قصة")}
    </Button>
  );
}
