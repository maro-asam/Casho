"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, Lock, RotateCcw, Search } from "lucide-react";
import type { StoreRole } from "@prisma/client";

import { SegmentedButtons } from "@/components/saas-page";
import { Switch } from "@/components/ui/switch";
import {
  MEMBER_ROLES,
  ROLE_LABELS,
  ROLE_PRESETS,
  isMemberPermission,
  permissionGroups,
  type MemberPermission,
  type MemberRole,
} from "@/lib/store/permissions";
import { cn } from "@/lib/utils";
import { lazyIntl, tdir, tr } from "@/lib/i18n/dashboard";

const nf = lazyIntl.number();

export type AccessValue = {
  role: MemberRole;
  /** The permissions the person ends up with (the preset's, or the picked ones). */
  permissions: MemberPermission[];
  allBranches: boolean;
  branchIds: string[];
};

export type BranchOption = { id: string; name: string; isActive: boolean; isDefault: boolean };

/** What the server action takes (actions/team/team.actions.ts → AccessInput). */
export function toAccessInput(value: AccessValue) {
  const preset = value.role === "STORE_CUSTOM" ? [] : ROLE_PRESETS[value.role];
  const custom = value.role === "STORE_CUSTOM" || !samePermissions(value.permissions, preset);
  return {
    role: value.role as StoreRole,
    permissions: value.permissions,
    customPermissions: custom,
    allBranches: value.allBranches,
    branchIds: value.allBranches ? [] : value.branchIds,
  };
}

function samePermissions(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && a.every((p) => b.includes(p));
}

export function presetFor(role: MemberRole): MemberPermission[] {
  return role === "STORE_CUSTOM" ? [] : [...ROLE_PRESETS[role]];
}

const ROLE_HINTS: Record<MemberRole, () => string> = {
  STORE_MANAGER: () => tr("بيدير الفرع: الطلبات والمنتجات والمخزون والكاشير والتقارير. مش بيدير الفريق ولا الإعدادات."),
  STORE_STAFF: () => tr("بيبيع من الكاشير ويتابع الطلبات والعملاء."),
  STORE_CUSTOM: () => tr("اختار بنفسك كل صلاحية من تحت."),
};

/** Role → permissions (picker with search, select all / none, per group) → branches. */
export function AccessEditor({
  value,
  onChange,
  grantable,
  branches,
  allBranchesAllowed,
}: {
  value: AccessValue;
  onChange: (next: AccessValue) => void;
  /** null = the owner: every member permission. Otherwise only these may be given. */
  grantable: readonly MemberPermission[] | null;
  branches: BranchOption[];
  allBranchesAllowed: boolean;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const groups = useMemo(() => permissionGroups(), []);
  const selected = useMemo(() => new Set(value.permissions), [value.permissions]);
  const may = (key: string) => isMemberPermission(key) && (grantable === null || grantable.includes(key));
  const grantableKeys = useMemo(
    () => groups.flatMap((g) => g.items.map((i) => i.key)).filter((k): k is MemberPermission => may(k)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [groups, grantable],
  );
  const total = grantableKeys.length;
  const preset = presetFor(value.role);
  const customized = value.role !== "STORE_CUSTOM" && !samePermissions(value.permissions, preset);

  const q = query.trim().toLowerCase();
  const filtered = groups
    .map((g) => ({
      ...g,
      items: q ? g.items.filter((i) => `${i.label} ${i.hint ?? ""} ${g.label}`.toLowerCase().includes(q)) : g.items,
    }))
    .filter((g) => g.items.length > 0);

  function setPermissions(next: Iterable<MemberPermission>) {
    const set = new Set(next);
    onChange({ ...value, permissions: grantableKeys.filter((k) => set.has(k)) });
  }

  function toggle(key: MemberPermission, on: boolean) {
    const next = new Set(selected);
    if (on) next.add(key);
    else next.delete(key);
    setPermissions(next);
  }

  function pickRole(role: MemberRole) {
    // The preset, cut to what this person may give.
    onChange({ ...value, role, permissions: presetFor(role).filter((p) => grantable === null || grantable.includes(p)) });
  }

  return (
    <div className="space-y-5" dir={tdir()}>
      {/* Role */}
      <section className="apple-card overflow-hidden">
        <div className="space-y-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[17px] leading-[22px] font-semibold">{tr("الدور")}</h2>
            <SegmentedButtons
              label={tr("الدور")}
              value={value.role}
              onChange={pickRole}
              options={MEMBER_ROLES.map((r) => [r, ROLE_LABELS[r]] as const)}
            />
          </div>
          <p className="text-[13px] leading-[18px] text-muted-foreground">{ROLE_HINTS[value.role]()}</p>
        </div>
      </section>

      {/* Permissions */}
      <section className="apple-card overflow-hidden">
        <div className="space-y-3 p-5 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="text-[17px] leading-[22px] font-semibold">{tr("الصلاحيات")}</h2>
              <p className="text-[13px] text-muted-foreground tabular-nums">
                {tr("{0} من {1} صلاحية", nf.format(value.permissions.length), nf.format(total))}
                {customized && <span className="text-(--sys-orange)"> · {tr("متعدّلة عن الافتراضي")}</span>}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              {customized && (
                <button type="button" onClick={() => pickRole(value.role)} className="apple-press inline-flex h-8 items-center gap-1 rounded-full px-3 text-[13px] text-primary hover:bg-primary/8">
                  <RotateCcw className="size-3.5" />
                  {tr("رجّع الافتراضي")}
                </button>
              )}
              <button type="button" onClick={() => setPermissions(grantableKeys)} className="apple-press inline-flex h-8 items-center rounded-full px-3 text-[13px] text-primary hover:bg-primary/8">
                {tr("تحديد الكل")}
              </button>
              <button type="button" onClick={() => setPermissions([])} className="apple-press inline-flex h-8 items-center rounded-full px-3 text-[13px] text-primary hover:bg-primary/8">
                {tr("إلغاء الكل")}
              </button>
            </div>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tr("ابحث عن صلاحية")}
              aria-label={tr("ابحث عن صلاحية")}
              className="h-10 w-full rounded-[12px] bg-(--fill-3) ps-9 pe-3 text-[15px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {/* Summary: one chip per group with how much of it is on. */}
          <ul className="flex flex-wrap gap-1.5" aria-label={tr("ملخص الصلاحيات")}>
            {groups.map((g) => {
              const keys = g.items.map((i) => i.key).filter(isMemberPermission);
              const on = keys.filter((k) => selected.has(k)).length;
              return (
                <li
                  key={g.id}
                  className={cn(
                    "inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[12px] tabular-nums",
                    on === 0 ? "bg-muted text-muted-foreground" : on === keys.length ? "bg-primary/12 text-primary" : "bg-primary/8 text-foreground/80",
                  )}
                >
                  {on === keys.length && on > 0 && <Check className="size-3" strokeWidth={3} />}
                  {g.label}
                  <span className="text-[11px] opacity-70">
                    {nf.format(on)}/{nf.format(keys.length)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="border-t-[0.5px] border-border">
          {filtered.length === 0 ? (
            <p className="px-5 py-8 text-center text-[15px] text-muted-foreground">{tr("مفيش صلاحية بالاسم ده")}</p>
          ) : (
            filtered.map((g) => {
              const keys = g.items.map((i) => i.key).filter((k): k is MemberPermission => may(k));
              const on = keys.filter((k) => selected.has(k)).length;
              const expanded = q ? true : (open[g.id] ?? on > 0);
              return (
                <div key={g.id} className="border-b-[0.5px] border-border last:border-b-0">
                  <div className="flex min-h-12 items-center gap-3 px-5">
                    <button
                      type="button"
                      onClick={() => setOpen((o) => ({ ...o, [g.id]: !expanded }))}
                      aria-expanded={expanded}
                      className="flex min-w-0 flex-1 items-center gap-2 py-3 text-start focus-visible:outline-none"
                    >
                      <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-200", !expanded && "-rotate-90 rtl:rotate-90")} />
                      <span className="text-[15px] font-semibold">{g.label}</span>
                      <span className="text-[13px] text-muted-foreground tabular-nums">
                        {nf.format(on)}/{nf.format(keys.length)}
                      </span>
                    </button>
                    {keys.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = new Set(selected);
                          for (const k of keys) {
                            if (on === keys.length) next.delete(k);
                            else next.add(k);
                          }
                          setPermissions(next);
                        }}
                        className="apple-press h-8 shrink-0 rounded-full px-3 text-[13px] text-primary hover:bg-primary/8"
                      >
                        {on === keys.length ? tr("شيل الكل") : tr("الكل")}
                      </button>
                    )}
                  </div>
                  {expanded && (
                    <ul className="apple-rows pb-1 [--row-inset:20px]">
                      {g.items.map((item) => {
                        const ownerOnly = item.ownerOnly || !isMemberPermission(item.key);
                        const locked = ownerOnly || !may(item.key);
                        const checked = !ownerOnly && isMemberPermission(item.key) && selected.has(item.key);
                        const id = `perm-${item.key}`;
                        return (
                          <li key={item.key} className={cn("flex min-h-11 items-center gap-3 px-5 py-2", locked && "opacity-60")}>
                            <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
                              <span className="flex items-center gap-1.5 text-[15px] leading-5">
                                {item.label}
                                {ownerOnly && <Lock className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />}
                              </span>
                              <span className="block text-[13px] leading-[18px] text-muted-foreground">
                                {ownerOnly ? tr("لصاحب المتجر بس — مينفعش تتدّى لحد") : !may(item.key) ? tr("مش معاك، فمتقدرش تدّيها") : item.hint}
                              </span>
                            </label>
                            <Switch
                              id={id}
                              className="apple-switch"
                              checked={checked}
                              disabled={locked}
                              onCheckedChange={(v) => isMemberPermission(item.key) && toggle(item.key, v)}
                            />
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Branches */}
      <BranchPicker value={value} onChange={onChange} branches={branches} allBranchesAllowed={allBranchesAllowed} />
    </div>
  );
}

export function BranchPicker({
  value,
  onChange,
  branches,
  allBranchesAllowed,
}: {
  value: Pick<AccessValue, "allBranches" | "branchIds">;
  onChange: (next: AccessValue) => void;
  branches: BranchOption[];
  allBranchesAllowed: boolean;
}) {
  const all = allBranchesAllowed && value.allBranches;
  const set = (patch: Partial<AccessValue>) => onChange({ ...(value as AccessValue), ...patch });
  return (
    <section className="apple-card overflow-hidden">
      <div className="space-y-0.5 p-5 pb-3">
        <h2 className="text-[17px] leading-[22px] font-semibold">{tr("الفروع")}</h2>
        <p className="text-[13px] text-muted-foreground">
          {tr("هيشوف ويشتغل في الفروع دي بس — مبيعاتها ومخزونها وورديّاتها. الطلبات الأونلاين بتظهر لكل اللي معاه صلاحية الطلبات.")}
        </p>
      </div>
      <ul className="apple-rows border-t-[0.5px] border-border [--row-inset:20px]">
        {allBranchesAllowed && (
          <li className="flex min-h-11 items-center gap-3 px-5 py-2">
            <label htmlFor="branches-all" className="min-w-0 flex-1 cursor-pointer text-[15px]">
              {tr("كل الفروع")}
              <span className="block text-[13px] text-muted-foreground">{tr("ويشمل أي فرع جديد تفتحه بعدين")}</span>
            </label>
            <Switch
              id="branches-all"
              className="apple-switch"
              checked={all}
              onCheckedChange={(v) => set({ allBranches: v, branchIds: v ? [] : value.branchIds })}
            />
          </li>
        )}
        {!all &&
          branches.map((b) => {
            const checked = value.branchIds.includes(b.id);
            return (
              <li key={b.id} className="flex min-h-11 items-center gap-3 px-5 py-2">
                <label htmlFor={`branch-${b.id}`} className="min-w-0 flex-1 cursor-pointer text-[15px]">
                  {b.name}
                  {(b.isDefault || !b.isActive) && (
                    <span className="block text-[13px] text-muted-foreground">
                      {b.isDefault ? tr("الفرع الرئيسي") : tr("متوقف")}
                    </span>
                  )}
                </label>
                <Switch
                  id={`branch-${b.id}`}
                  className="apple-switch"
                  checked={checked}
                  onCheckedChange={(v) =>
                    set({ allBranches: false, branchIds: v ? [...value.branchIds, b.id] : value.branchIds.filter((id) => id !== b.id) })
                  }
                />
              </li>
            );
          })}
      </ul>
      {!all && value.branchIds.length === 0 && (
        <p className="border-t-[0.5px] border-border px-5 py-3 text-[13px] text-(--sys-orange)">{tr("اختار فرع واحد على الأقل")}</p>
      )}
    </section>
  );
}
