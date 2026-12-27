"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Eye, EyeOff, KeyRound, Loader2, Wand2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { tr, tdir, trv } from "@/lib/i18n/dashboard";

type Props = {
  email: string;
  action: (password: string) => Promise<{ success: boolean; message: string }>;
};

/** Letters without look-alikes (0/O, 1/l/I) so the password reads well over the phone. */
const ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ";
const DIGITS = "23456789";

function generatePassword(): string {
  const pick = (set: string, n: number) => {
    const bytes = crypto.getRandomValues(new Uint32Array(n));
    return Array.from(bytes, (b) => set[b % set.length]).join("");
  };
  return `${pick(ALPHABET, 8)}${pick(DIGITS, 4)}`;
}

/**
 * Super admin: types (or generates) a new password for an account. The old one
 * is a one-way hash and can't be shown; the new one is shown here once so the
 * admin can send it to the person.
 */
export function SetPasswordButton({ email, action }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(true);
  const [saved, setSaved] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  const reset = () => {
    setPassword("");
    setSaved(null);
    setCopied(false);
    setVisible(true);
  };

  const submit = () =>
    start(async () => {
      const result = await action(password);
      if (result.success) {
        toast.success(trv(result.message));
        setSaved(password);
        router.refresh();
      } else toast.error(trv(result.message));
    });

  const copy = async () => {
    if (!saved) return;
    try {
      await navigator.clipboard.writeText(saved);
      setCopied(true);
    } catch {
      toast.error(tr("مقدرناش ننسخ، انسخها بإيدك"));
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (pending) return;
        setOpen(o);
        if (!o) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <KeyRound className="size-3.5" />
          {tr("تغيير كلمة المرور")}
        </Button>
      </DialogTrigger>
      <DialogContent dir={tdir()} className="sm:max-w-md">
        {saved ? (
          <div className="space-y-4">
            <DialogHeader>
              <DialogTitle>{tr("اتغيرت كلمة المرور")}</DialogTitle>
              <DialogDescription>{tr("ابعتها لصاحب الحساب. مش هتظهر تاني بعد ما تقفل الشباك ده.")}</DialogDescription>
            </DialogHeader>
            <div className="space-y-1.5 rounded-[12px] bg-(--fill-3) p-3 text-[15px]">
              <p className="text-muted-foreground">{tr("البريد")}</p>
              <p className="font-mono" dir="ltr">{email}</p>
              <p className="pt-2 text-muted-foreground">{tr("كلمة المرور الجديدة")}</p>
              <p className="font-mono text-base font-semibold select-all" dir="ltr">{saved}</p>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={copy}>
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                {copied ? tr("اتنسخت") : tr("انسخ كلمة المرور")}
              </Button>
              <Button type="button" onClick={() => setOpen(false)}>
                {tr("تمام")}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (password) submit();
            }}
          >
            <DialogHeader>
              <DialogTitle>{tr("كلمة مرور جديدة للحساب")}</DialogTitle>
              <DialogDescription>
                {tr("كلمة المرور القديمة متخزنة متشفّرة ومحدش يقدر يشوفها، فهنا بتحط واحدة جديدة مكانها. كل الأجهزة المفتوحة على الحساب هتخرج.")}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-1.5">
              <Label htmlFor="admin-new-password">{tr("كلمة المرور الجديدة")}</Label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input
                    id="admin-new-password"
                    dir="ltr"
                    type={visible ? "text" : "password"}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pe-9 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setVisible((v) => !v)}
                    className="absolute inset-y-0 end-0 flex w-9 items-center justify-center text-muted-foreground hover:text-foreground"
                    aria-label={visible ? tr("إخفاء") : tr("إظهار")}
                  >
                    {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                <Button type="button" variant="outline" onClick={() => setPassword(generatePassword())}>
                  <Wand2 className="size-4" />
                  {tr("اعمل واحدة")}
                </Button>
              </div>
              <p className="text-[13px] text-muted-foreground">{tr("٨ حروف على الأقل وفيها رقم.")}</p>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
                {tr("رجوع")}
              </Button>
              <Button type="submit" disabled={!password || pending}>
                {pending ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
                {tr("احفظ كلمة المرور")}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
