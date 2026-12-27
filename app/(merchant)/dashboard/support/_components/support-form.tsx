"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import { Card } from "@/components/saas-page";
import { createSupportRequest } from "@/actions/support/create-support.actions";

import { SendHorizonal, Loader2} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { tr } from "@/lib/i18n/dashboard";

export default function SupportForm() {
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await createSupportRequest(formData);

      if (result?.success) {
        toast.success(tr("تم إرسال الطلب بنجاح"));
      } else {
        toast.error(result?.message || tr("حدث خطأ أثناء الإرسال"));
      }
    });
  }

  return (
    <Card
      title={tr("إرسال طلب دعم")}
      subtitle={tr("اشرح المشكلة أو الطلب الذي تحتاجه وسيقوم فريق Casho بمراجعته في أسرع وقت ممكن.")}
      action={<span className="text-[13px] text-muted-foreground">{tr("الرد خلال 24 ساعة")}</span>}
      className="max-w-3xl"
    >
        <form action={handleSubmit} className="space-y-5 px-5 pb-5">
          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-medium">{tr("عنوان المشكلة")}</label>

            <Input
              name="title"
              placeholder={tr("مثال: مشكلة في استقبال الطلبات")}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-medium">{tr("تفاصيل الطلب")}</label>

            <Textarea
              name="message"
              placeholder={tr("اكتب كل التفاصيل المتعلقة بالمشكلة أو الطلب...")}
              className="min-h-40 resize-none"
              required
            />
          </div>

          <div className="flex justify-start">
            <Button type="submit" className="px-6" disabled={pending}>
              {pending ? (
                <>
                  <Loader2 className="me-2 size-4 animate-spin" />
                  {tr("جاري الإرسال...")}
                </>
              ) : (
                <>
                  <SendHorizonal className="me-2 size-4" />
                  {tr("إرسال الطلب")}
                </>
              )}
            </Button>
          </div>
        </form>
    </Card>
  );
}
