import Link from "next/link";
import { Wallet } from "lucide-react";
import { Card } from "@/components/saas-page";
import { Monogram } from "@/components/sales/sales-summary";
import { fmtDate, fmtMoney } from "@/lib/sales/format";
import type { listUnattributedPayers } from "@/lib/sales/queries";
import { AssignCustomerDialog, type CreditChoices } from "./sales-dialogs";
import { tr } from "@/lib/i18n/dashboard";

type Payers = Awaited<ReturnType<typeof listUnattributedPayers>>;

/**
 * Merchants who paid since the start of last month without a rep's link.
 * A super admin assigns one and credits the rep for those payments
 * (`credit`); other admins assign from now on. Hidden when empty.
 */
export function UnattributedPayers({
  payers,
  reps,
  credit,
  thisMonthStart,
}: {
  payers: Payers;
  reps: { id: string; label: string }[];
  credit?: CreditChoices;
  /** First payment on/after this → credit from this month by default, else from last month. */
  thisMonthStart: Date;
}) {
  if (!payers.rows.length) return null;
  return (
    <Card
      title={tr("دفعوا ومن غير مندوب")}
      subtitle={
        credit
          ? tr("تجار دفعوا اشتراك من أول الشهر اللي فات ومش منسوبين لحد. انسب العميل للمندوب اللي جابه، والعمولة بتتحسب على الدفعة اللي فاتت.")
          : tr("تجار دفعوا اشتراك من أول الشهر اللي فات ومش منسوبين لحد. حساب العمولة على الدفعات اللي فاتت للسوبر أدمن بس.")
      }
      icon={Wallet}
    >
      <ul className="apple-rows pb-2 [--row-inset:72px]">
        {payers.rows.map((p) => {
          const label = p.store.name || p.customer.name || p.customer.email;
          return (
            <li key={p.customer.id} className="flex flex-col gap-3 px-5 py-3 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <Monogram name={label} />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <Link href={`/admin/stores/${p.store.slug}`} className="block truncate text-[15px] font-semibold hover:underline">
                    {label}
                  </Link>
                  <p className="truncate text-[13px] text-muted-foreground">
                    <bdi dir="ltr">{p.customer.email}</bdi>
                    {p.customer.phone_number && (
                      <>
                        {" · "}
                        <bdi dir="ltr">{p.customer.phone_number}</bdi>
                      </>
                    )}
                  </p>
                  <p className="text-[13px] text-muted-foreground">
                    {tr("آخر دفعة")} {fmtDate(p.lastPaidAt)} · {fmtMoney(p.paid)}
                    {p.payments > 1 && tr(" على {0} دفعات", p.payments)}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center self-end sm:self-center">
                <AssignCustomerDialog
                  reps={reps}
                  customerUserId={p.customer.id}
                  customerLabel={`${label} — ${p.customer.email}`}
                  triggerLabel={tr("نسب لمندوب")}
                  trigger="row"
                  credit={credit}
                  defaultCredit={p.firstPaidAt >= thisMonthStart ? "thisMonth" : "lastMonth"}
                />
              </div>
            </li>
          );
        })}
      </ul>
      {payers.total > payers.rows.length && (
        <p className="px-5 pb-4 text-[13px] text-muted-foreground">
          {tr("ظاهر {0} من {1} — ابحث بالاسم أو البريد فوق عشان توصل للباقي.", payers.rows.length, payers.total)}
        </p>
      )}
    </Card>
  );
}
