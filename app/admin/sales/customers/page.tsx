import Link from "next/link";
import { SearchX, Users } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/page-guard";
import {
  ListCard,
  Unavailable,
  Segmented,
  appleButton,
  Pager,
  SearchInput,
  SelectFilter,
  readPage,
  readParam,
  type SearchParamsRecord,
} from "@/components/saas-page";
import { CustomersTable } from "@/components/sales/customers-table";
import { prisma } from "@/lib/prisma";
import {
  PAGE_SIZE,
  countCustomersByState,
  listAttributedCustomers,
  listUnattributedPayers,
  type CustomerFilter,
  type SalesScope,
} from "@/lib/sales/queries";
import { cairoDayFromKey, creditStartChoices } from "@/lib/sales/rules";
import { AssignCustomerDialog } from "../_components/sales-dialogs";
import { UnattributedPayers } from "../_components/unattributed-payers";
import { tr } from "@/lib/i18n/dashboard";

const BASE_PATH = "/admin/sales/customers";
const FILTERS: CustomerFilter[] = ["signup", "eligible", "expired"];

export default async function AdminSalesCustomersPage({ searchParams }: { searchParams?: Promise<SearchParamsRecord> }) {
  const admin = await requireAdminPage();
  const params = await searchParams;
  // Super admins may credit a rep for payments already made (from the 1st of this or last month).
  const choices = creditStartChoices();
  const credit = admin.role === "SUPER_ADMIN" ? choices : undefined;
  const thisMonthStart = cairoDayFromKey(choices.thisMonth)!;
  const q = readParam(params, "q");
  const rawState = readParam(params, "state");
  const state = FILTERS.find((f) => f === rawState);

  const reps = await prisma.salesRep.findMany({
    orderBy: { createdAt: "asc" },
    select: { id: true, status: true, user: { select: { name: true, email: true } } },
  });
  const repParam = readParam(params, "rep");
  const repId = reps.some((r) => r.id === repParam) ? repParam : undefined;
  const scope: SalesScope = repId ? { salesRepId: repId } : { all: true };

  const [counts, list, payers] = await Promise.all([
    countCustomersByState(scope, q),
    listAttributedCustomers(scope, { q, filter: state, page: readPage(params) }),
    // Only on the plain list: a rep or state filter is about attributed customers.
    repId || state ? null : listUnattributedPayers({ since: cairoDayFromKey(choices.lastMonth)!, q }),
  ]);

  const repOptions = reps.map((r) => ({ id: r.id, label: `${r.user.name ?? r.user.email}${r.status === "DISABLED" ? tr(" (موقوف)") : ""}` }));
  const activeReps = repOptions.filter((_, i) => reps[i].status === "ACTIVE");
  const filtered = !!(q || state || repId);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Segmented
          label={tr("حالة العملاء")}
          param="state"
          basePath={BASE_PATH}
          searchParams={params}
          segments={[
            { label: tr("الكل"), count: counts.all },
            { label: tr("سجّل ولم يدفع"), value: "signup", count: counts.signup },
            { label: tr("مؤهل حاليًا"), value: "eligible", count: counts.eligible },
            { label: tr("انتهت الأهلية"), value: "expired", count: counts.expired },
          ]}
        />
        <AssignCustomerDialog reps={activeReps} triggerLabel={tr("نسب عميل بالبريد")} trigger="page" credit={credit} defaultCredit={credit ? "thisMonth" : "none"} />
      </div>

      {payers && <UnattributedPayers payers={payers} reps={activeReps} credit={credit} thisMonthStart={thisMonthStart} />}

      <ListCard
        toolbar={
          <>
            <SearchInput placeholder={tr("ابحث بالاسم أو البريد أو الموبايل أو المتجر")} />
            <SelectFilter param="rep" allLabel={tr("كل المندوبين")} label={tr("المندوب")} options={repOptions.map((r) => ({ value: r.id, label: r.label }))} />
          </>
        }
        footer={<Pager page={list.page} pageSize={PAGE_SIZE} total={list.total} basePath={BASE_PATH} searchParams={params} noun={tr("عميل")} />}
      >
        {list.rows.length === 0 ? (
          filtered ? (
            <Unavailable
              icon={SearchX}
              title={tr("مفيش عملاء بالفلاتر دي")}
              action={
                <Link href={BASE_PATH} className={appleButton.plain}>
                  {tr("مسح الفلاتر")}
                </Link>
              }
            />
          ) : (
            <Unavailable icon={Users} title={tr("مفيش عملاء منسوبين لسه")} description={tr("أول ما تاجر يسجل من رابط مندوب هيظهر هنا.")} />
          )
        ) : (
          <CustomersTable
            rows={list.rows}
            detailBase={BASE_PATH}
            showRep
            className="border-t-[0.5px] border-border"
            actions={(row) => (
              <AssignCustomerDialog
                reps={activeReps}
                customerUserId={row.customer.id}
                currentRepId={row.salesRepId}
                triggerLabel={tr("نقل")}
                trigger="row"
                credit={credit}
              />
            )}
          />
        )}
      </ListCard>

      {/* Group footer, Settings style: the rule that defines the list, under it. */}
      <p className="-mt-2 px-5 text-[13px] text-muted-foreground">{tr("العميل = حساب التاجر، وبيتحسب «مكتسب» مرة واحدة مع أول خصم اشتراك موثّق.")}</p>
    </div>
  );
}
