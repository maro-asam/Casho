"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { setUserPasswordAction } from "@/actions/admin/admin-users.actions";

/** Super admin: sets a password on an account (e.g. a Google signup that wants email + password too). */
export function SetPasswordDialog({ userId, email, hasPassword }: { userId: string; email: string; hasPassword: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const onOpenChange = (next: boolean) => {
    if (pending) return;
    setOpen(next);
    if (!next) {
      setPassword("");
      setError(null);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await setUserPasswordAction(userId, password);
      if (!result.success) {
        setError(result.message);
        return;
      }
      toast.success(result.message);
      onOpenChange(false);
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <KeyRound className="size-3.5" />
          {hasPassword ? "تغيير كلمة المرور" : "تعيين كلمة مرور"}
        </Button>
      </DialogTrigger>
      <DialogContent dir="rtl">
        <DialogHeader>
          <DialogTitle>{hasPassword ? "تغيير كلمة المرور" : "تعيين كلمة مرور"}</DialogTitle>
          <DialogDescription>
            المستخدم هيقدر يدخل بـ <span dir="ltr">{email}</span> وكلمة المرور دي. الدخول بجوجل هيفضل شغال لو كان مربوط. كل الجلسات المفتوحة هتتقفل.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={submit}>
          <div className="space-y-1.5">
            <Label htmlFor="new-password">كلمة المرور الجديدة</Label>
            <Input
              id="new-password"
              type="text"
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
              aria-invalid={!!error}
            />
            <p className={error ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
              {error ?? "8 أحرف على الأقل وفيها رقم. ابعتها للتاجر واطلب منه يغيرها بعد ما يدخل."}
            </p>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="ghost" disabled={pending}>
                رجوع
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending || password.length < 8}>
              {pending && <Loader2 className="size-4 animate-spin" />}
              حفظ كلمة المرور
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
