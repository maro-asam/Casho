import Link from "next/link";
import { SearchX } from "lucide-react";
import { Unavailable, appleButton } from "@/components/saas-page";
import { tr } from "@/lib/i18n/dashboard";

export default function LeadNotFound() {
  return (
    <div className="apple-card">
      <Unavailable
        icon={SearchX}
        title={tr("الليد ده مش موجود")}
        action={
          <Link href="/admin/leads/list" className={appleButton.tinted}>
            {tr("كل الليدز")}
          </Link>
        }
      />
    </div>
  );
}
