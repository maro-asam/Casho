"use client";

import { useState } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, Eye, EyeOff, GalleryHorizontalEnd, GripVertical, Image as ImageIcon, Loader2, Plus, ScanEye, Sparkles, Trash2 } from "lucide-react";
import {
  AddHomeBlockAction,
  DeleteHomeBlockAction,
  InsertSectionAction,
  UpdateSectionOrderAction,
  UpdateThemeSectionsAction,
} from "@/actions/settings/theme.actions";
import { appleButton, appleMenu } from "@/components/saas-page";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { blockIdOf, blockSlot, isBlockSlot, starterBlock } from "@/lib/home-blocks/blocks";
import { DEFAULT_SECTION_ORDER, type HomeBlock, type HomeBlockKind, type HomePageSections, type HomeSlot, type SectionKey } from "@/types/store-theme.types";
import { cn } from "@/lib/utils";
import { useBuilder } from "../BuilderContext";
import { HomeBlockEditor } from "../block-editor";
import { SECTION_GROUP_LABELS, SECTION_META, SectionThumb, allSectionKeys, isSectionKey, type SectionGroup } from "../section-meta";
import { SectionContentEditor, hasContentEditor } from "../section-editors";
import { Group, IconTile, NavRow, PanelBody, SwitchRow } from "../studio-ui";
import { lazyIntl, tdir, tr } from "@/lib/i18n/dashboard";

const nf = lazyIntl.number();

/** Blocks added in this visit, until the server data catches up (they start as `starterBlock`). */
const justAdded = new Map<string, HomeBlock>();

/** Saved order first (with the merchant's images and banners), then any section that isn't in it yet (same rule as the storefront). */
function resolveOrder(home: HomePageSections, keys: SectionKey[], blocks: Record<string, HomeBlock>): HomeSlot[] {
  const base = (home.sectionOrder ?? DEFAULT_SECTION_ORDER).filter(
    (k) => (isSectionKey(k) && keys.includes(k)) || (isBlockSlot(k) && Boolean(blocks[blockIdOf(k)])),
  );
  const rest = keys.filter((k) => !base.includes(k));
  return [...base, ...rest];
}

function useBlocks() {
  const { theme } = useBuilder();
  const saved = theme.sectionContent.blocks ?? {};
  for (const id of justAdded.keys()) if (saved[id]) justAdded.delete(id);
  return { ...Object.fromEntries(justAdded), ...saved } as Record<string, HomeBlock>;
}

export function useSections() {
  const { storeId, theme, save, navigate } = useBuilder();
  const blocks = useBlocks();
  const home = theme.sections.home;
  const keys = allSectionKeys(theme.presetId);
  const [order, setOrder] = useState<HomeSlot[]>(() => resolveOrder(home, keys, blocks));
  const [visible, setVisible] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(keys.map((k) => [k, Boolean(home[k as keyof HomePageSections])])),
  );
  // Blocks are on the page for as long as they exist.
  const isShown = (slot: HomeSlot) => (isBlockSlot(slot) ? true : Boolean(visible[slot]));
  const enabled = order.filter(isShown);
  const hidden = order.filter((k): k is SectionKey => !isShown(k));

  /** New order for the visible list; hidden sections keep their relative order after them. */
  function reorder(nextEnabled: HomeSlot[]) {
    const previous = order;
    const next = [...nextEnabled, ...order.filter((k) => !nextEnabled.includes(k))];
    setOrder(next);
    void save(() => UpdateSectionOrderAction({ storeId, order: next, target: "draft" }), { onError: () => setOrder(previous) });
  }

  function setShown(key: SectionKey, on: boolean) {
    setVisible((v) => ({ ...v, [key]: on }));
    void save(() => UpdateThemeSectionsAction({ storeId, page: "home", updates: { [key]: on }, target: "draft" }), {
      onError: () => setVisible((v) => ({ ...v, [key]: !on })),
    });
  }

  const lastVisible = () => [...order].reverse().find(isShown) ?? null;

  async function add(key: SectionKey) {
    // Right after the last visible section.
    const last = order.reduce((at, k, i) => (isShown(k) ? i : at), -1);
    const without = order.filter((k) => k !== key);
    const index = Math.min(last + 1, without.length);
    setOrder([...without.slice(0, index), key, ...without.slice(index)]);
    setVisible((v) => ({ ...v, [key]: true }));
    return save(() => InsertSectionAction({ storeId, key, index, target: "draft" }));
  }

  /** A new image or banner right after `after` (the end of the page when null), then open it. */
  async function addBlock(kind: HomeBlockKind, after: HomeSlot | null = lastVisible()) {
    let id: string | undefined;
    const ok = await save(async () => {
      const result = await AddHomeBlockAction({ storeId, kind, after, target: "draft" });
      id = result.id;
      return result;
    });
    if (!ok || !id) return;
    justAdded.set(id, starterBlock(kind));
    const slot = blockSlot(id);
    setOrder((o) => {
      const at = after === null ? 0 : o.indexOf(after) + 1;
      return [...o.slice(0, at), slot, ...o.slice(at)];
    });
    navigate("sections", slot);
  }

  async function removeBlock(slot: HomeSlot) {
    if (!isBlockSlot(slot)) return;
    const previous = order;
    setOrder((o) => o.filter((k) => k !== slot));
    const id = blockIdOf(slot);
    const ok = await save(() => DeleteHomeBlockAction({ storeId, id, target: "draft" }), { onError: () => setOrder(previous) });
    if (ok) justAdded.delete(id);
    return ok;
  }

  return { order, enabled, hidden, visible, blocks, reorder, setShown, add, addBlock, removeBlock };
}

/** Marks a section only the current theme (or a few) offers. */
function ThemeOnlyBadge() {
  const { theme } = useBuilder();
  return (
    <span
      title={tr("قسم خاص بثيم {0}", theme.presetName)}
      className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-(--sys-indigo)/10 px-1.5 py-px text-[10px] font-medium text-(--sys-indigo)"
    >
      <Sparkles className="size-2.5" />
      {tr("خاص بالثيم")}
    </span>
  );
}

// ─── Block labels ─────────────────────────────────────────────────────────────

function blockLabel(block: HomeBlock | undefined) {
  return block?.kind === "banner" ? tr("بانر") : tr("صورة عرضية");
}

function blockDescription(block: HomeBlock | undefined) {
  if (!block) return "";
  if (block.kind === "banner") return block.headline || (block.image ? tr("بانر بصورة") : tr("لسه فاضي — اضغط وحط صورتك وكلامك"));
  if (!block.image) return tr("لسه فاضية — اضغط وارفع صورتك");
  return block.alt || (block.width === "contained" ? tr("جوه هوامش الصفحة") : tr("بعرض الشاشة كلها"));
}

/** The block's own image as a small tile, or an icon until there is one. */
function BlockTile({ block, className }: { block: HomeBlock | undefined; className?: string }) {
  if (block?.image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- merchant upload, tiny preview
      <img src={block.image} alt="" className={cn("size-[29px] shrink-0 rounded-[7px] object-cover ring-1 ring-foreground/10", className)} />
    );
  }
  return <IconTile icon={block?.kind === "banner" ? GalleryHorizontalEnd : ImageIcon} tint="bg-pink-500" className={className} />;
}

/** "+" menu: add an image or a banner right under a row. */
function AddBelowMenu({ label, onPick }: { label: string; onPick: (kind: HomeBlockKind) => void }) {
  return (
    <DropdownMenu dir={tdir()} modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={tr("ضيف صورة أو بانر تحت {0}", label)}
          title={tr("ضيف صورة أو بانر تحته")}
          className="apple-press grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <Plus className="size-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={appleMenu}>
        <DropdownMenuItem onSelect={() => onPick("image")}>
          <ImageIcon />
          {tr("صورة عرضية تحته")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onPick("banner")}>
          <GalleryHorizontalEnd />
          {tr("بانر بكلام تحته")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─── List ─────────────────────────────────────────────────────────────────────

function SortableRow({
  id,
  block,
  onOpen,
  onHide,
  onAddBelow,
}: {
  id: HomeSlot;
  block?: HomeBlock;
  onOpen: () => void;
  onHide: () => void;
  onAddBelow: (kind: HomeBlockKind) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const isBlock = isBlockSlot(id);
  const meta = isBlock ? null : SECTION_META[id as SectionKey];
  const label = meta ? meta.label : blockLabel(block);
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("relative bg-card", isDragging && "z-10 rounded-[14px] shadow-[0_12px_32px_rgba(0,0,0,0.18)]")}
    >
      <div className="flex min-h-14 items-center gap-1 ps-1.5 pe-2">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={tr("اسحب عشان ترتّب {0}", label)}
          className="grid h-11 w-8 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-(--label-3) hover:text-muted-foreground active:cursor-grabbing"
        >
          <GripVertical className="size-4" />
        </button>
        <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg py-2 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {meta ? <IconTile icon={meta.icon} tint={meta.tint} /> : <BlockTile block={block} />}
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5">
              <span className="truncate text-[15px] leading-5">{label}</span>
              {meta?.themes && <ThemeOnlyBadge />}
            </span>
            <span className="block truncate text-[12px] leading-4 text-muted-foreground">{meta ? meta.description : blockDescription(block)}</span>
          </span>
        </button>
        <AddBelowMenu label={label} onPick={onAddBelow} />
        <button
          type="button"
          onClick={onHide}
          aria-label={isBlock ? tr("امسح {0}", label) : tr("إخفاء {0}", label)}
          className={cn(
            "apple-press grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted",
            isBlock ? "hover:bg-(--sys-red)/10 hover:text-(--sys-red)" : "hover:text-foreground",
          )}
        >
          {isBlock ? <Trash2 className="size-4" /> : <EyeOff className="size-4" />}
        </button>
      </div>
    </div>
  );
}

function SectionList() {
  const { navigate } = useBuilder();
  const { enabled, blocks, reorder, setShown, addBlock, removeBlock } = useSections();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    reorder(arrayMove(enabled, enabled.indexOf(active.id as HomeSlot), enabled.indexOf(over.id as HomeSlot)));
  }

  return (
    <PanelBody>
      <p className="-mt-1 px-1 text-[13px] leading-[18px] text-muted-foreground">
        {tr("ده ترتيب صفحتك الرئيسية من فوق لتحت. اسحب عشان ترتّب، أو اضغط على قسم في المعاينة عشان تفتحه. علامة + بتضيف صورة أو بانر تحت أي قسم.")}
      </p>

      <section className="space-y-1.5">
        <h3 className="px-4 text-[13px] text-muted-foreground">{tr("في صفحتك · {0}", nf.format(enabled.length))}</h3>
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={enabled} strategy={verticalListSortingStrategy}>
            <div className="apple-rows overflow-hidden rounded-[14px] bg-card [--row-inset:84px]">
              {enabled.map((key) => (
                <SortableRow
                  key={key}
                  id={key}
                  block={isBlockSlot(key) ? blocks[blockIdOf(key)] : undefined}
                  onOpen={() => navigate("sections", key)}
                  onHide={() => (isBlockSlot(key) ? void removeBlock(key) : setShown(key, false))}
                  onAddBelow={(kind) => void addBlock(kind, key)}
                />
              ))}
              {enabled.length === 0 && <p className="px-4 py-6 text-center text-[13px] text-muted-foreground">{tr("الصفحة الرئيسية فاضية — ضيف قسم.")}</p>}
            </div>
          </SortableContext>
        </DndContext>
      </section>

      <button type="button" onClick={() => navigate("sections", "library")} className={cn(appleButton.filled, "w-full")}>
        <Plus className="size-4" strokeWidth={2.4} />
        {tr("إضافة قسم أو صورة")}
      </button>
      <p className="-mt-3 px-4 text-center text-[12px] leading-[17px] text-muted-foreground">
        {tr("الأقسام المخفية بتفضل بمحتواها، وترجع زي ما هي لما تضيفها تاني.")}
      </p>
    </PanelBody>
  );
}

// ─── Library ──────────────────────────────────────────────────────────────────

/** Schematic of a block kind for the library (color-neutral, no images). */
function BlockKindThumb({ kind }: { kind: HomeBlockKind }) {
  return (
    <div aria-hidden className="relative aspect-16/10 overflow-hidden rounded-[10px] bg-(--fill-3)/60 p-2 ring-1 ring-foreground/8">
      <div className="flex h-full flex-col justify-center gap-1.5">
        <div className="h-1 w-full rounded-full bg-foreground/10" />
        {kind === "image" ? (
          <div className="grid h-1/2 place-items-center rounded-[5px] bg-linear-to-br from-pink-500/30 to-(--sys-orange)/40">
            <ImageIcon className="size-3.5 text-foreground/50" />
          </div>
        ) : (
          <div className="flex h-1/2 flex-col items-center justify-center gap-1 rounded-[5px] bg-linear-to-br from-primary/40 to-primary/75">
            <div className="h-1 w-1/2 rounded-full bg-white/90" />
            <div className="h-1.5 w-6 rounded-full bg-white" />
          </div>
        )}
        <div className="h-1 w-full rounded-full bg-foreground/10" />
      </div>
    </div>
  );
}

function SectionLibrary() {
  const { navigate } = useBuilder();
  const { hidden, add, addBlock } = useSections();
  const [adding, setAdding] = useState<string | null>(null);
  const groups = (Object.keys(SECTION_GROUP_LABELS) as SectionGroup[])
    .map((g) => ({ g, keys: hidden.filter((k) => SECTION_META[k].group === g) }))
    .filter((x) => x.keys.length);

  async function pick(key: SectionKey) {
    setAdding(key);
    const ok = await add(key);
    setAdding(null);
    if (ok) navigate("sections", key);
  }

  async function pickBlock(kind: HomeBlockKind) {
    setAdding(kind);
    await addBlock(kind);
    setAdding(null);
  }

  const tile =
    "apple-press group flex flex-col gap-2 rounded-[14px] bg-card p-2 text-start ring-1 ring-transparent transition-shadow hover:ring-foreground/10 focus-visible:outline-none focus-visible:ring-primary/50 disabled:opacity-60";

  return (
    <PanelBody>
      <p className="-mt-1 px-1 text-[13px] leading-[18px] text-muted-foreground">
        {tr("اختار قسم يتضاف آخر صفحتك — وبعدها رتّبه وعدّل كلامه.")}
      </p>

      <Group title={tr("صور وبانرات")} footer={tr("ضيف منهم قد ما تحب، وحط كل واحدة بين أي قسمين.")} plain>
        <div className="grid grid-cols-2 gap-2.5">
          {(
            [
              ["image", tr("صورة عرضية"), tr("صورتك كاملة بعرض الصفحة، ولو حبيت بلينك.")],
              ["banner", tr("بانر بكلام"), tr("صورة عليها عنوان وزرار بشكل الثيم.")],
            ] as const
          ).map(([kind, label, description]) => (
            <button key={kind} type="button" disabled={adding !== null} onClick={() => pickBlock(kind)} className={tile}>
              <BlockKindThumb kind={kind} />
              <span className="px-1 pb-0.5">
                <span className="flex items-center justify-between gap-1">
                  <span className="truncate text-[13px] leading-[18px] font-medium">{label}</span>
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-transform group-hover:scale-110">
                    {adding === kind ? <Loader2 className="size-3 animate-spin" /> : <Plus className="size-3" strokeWidth={3} />}
                  </span>
                </span>
                <span className="mt-0.5 line-clamp-2 block text-[11px] leading-[15px] text-muted-foreground">{description}</span>
              </span>
            </button>
          ))}
        </div>
      </Group>

      {groups.map(({ g, keys }) => (
        <Group key={g} title={SECTION_GROUP_LABELS[g]} plain>
          <div className="grid grid-cols-2 gap-2.5">
            {keys.map((key) => {
              const meta = SECTION_META[key];
              return (
                <button key={key} type="button" disabled={adding !== null} onClick={() => pick(key)} className={tile}>
                  <SectionThumb id={key} className="bg-(--fill-3)/60" />
                  <span className="px-1 pb-0.5">
                    <span className="flex items-center justify-between gap-1">
                      <span className="flex min-w-0 items-center gap-1">
                        <span className="truncate text-[13px] leading-[18px] font-medium">{meta.label}</span>
                        {meta.themes && <ThemeOnlyBadge />}
                      </span>
                      <span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-transform group-hover:scale-110">
                        <Plus className="size-3" strokeWidth={3} />
                      </span>
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-[11px] leading-[15px] text-muted-foreground">{meta.description}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </Group>
      ))}
    </PanelBody>
  );
}

// ─── Detail ───────────────────────────────────────────────────────────────────

/** Up / down within the visible order. */
function OrderControls({ slot }: { slot: HomeSlot }) {
  const { focusRegion } = useBuilder();
  const { enabled, reorder } = useSections();
  const index = enabled.indexOf(slot);

  function move(by: -1 | 1) {
    const to = index + by;
    if (index < 0 || to < 0 || to >= enabled.length) return;
    reorder(arrayMove(enabled, index, to));
    window.setTimeout(() => focusRegion(slot), 900);
  }

  if (index < 0 || enabled.length < 2) return null;
  return (
    <div className="flex items-center gap-2 px-4 py-2.5">
      <span className="flex-1 text-[15px]">{tr("الترتيب")}</span>
      <span className="text-[13px] text-muted-foreground tabular-nums">{tr("{0} من {1}", nf.format(index + 1), nf.format(enabled.length))}</span>
      <button type="button" aria-label={tr("لفوق")} onClick={() => move(-1)} disabled={index <= 0} className={cn(appleButton.tinted, "size-9 px-0")}>
        <ArrowUp className="size-4" />
      </button>
      <button type="button" aria-label={tr("لتحت")} onClick={() => move(1)} disabled={index >= enabled.length - 1} className={cn(appleButton.tinted, "size-9 px-0")}>
        <ArrowDown className="size-4" />
      </button>
    </div>
  );
}

function SectionDetail({ sectionKey }: { sectionKey: SectionKey }) {
  const { navigate, focusRegion } = useBuilder();
  const { visible, setShown, addBlock } = useSections();
  const meta = SECTION_META[sectionKey];
  const on = visible[sectionKey];

  return (
    <PanelBody>
      <div className="flex items-start gap-3 rounded-[18px] bg-card p-3">
        <SectionThumb id={sectionKey} className="w-28 shrink-0 bg-(--fill-3)/60" />
        <div className="min-w-0 flex-1 space-y-2 pt-0.5">
          <p className="text-[13px] leading-[18px] text-muted-foreground">{meta.description}</p>
          {on && (
            <button type="button" onClick={() => focusRegion(sectionKey)} className={cn(appleButton.plain, "mx-0 -ms-2 h-8 text-[13px]")}>
              <ScanEye className="size-4" />
              {tr("وريني مكانه")}
            </button>
          )}
        </div>
      </div>

      <Group>
        <SwitchRow icon={on ? Eye : EyeOff} tint={on ? "bg-(--sys-green)" : "bg-(--sys-gray)"} label={tr("ظاهر في الصفحة")} checked={on} onCheckedChange={(v) => setShown(sectionKey, v)} />
        {on && <OrderControls slot={sectionKey} />}
      </Group>

      {hasContentEditor(sectionKey) ? (
        <SectionContentEditor sectionKey={sectionKey} />
      ) : (
        <p className="px-4 text-[13px] leading-[18px] text-muted-foreground">
          {meta.source ? tr("القسم ده بيتملي لوحده من بيانات متجرك.") : tr("القسم ده بيتملي لوحده من منتجاتك.")}
        </p>
      )}

      {meta.source && (
        <Group>
          <NavRow label={meta.source.label} href={meta.source.href} />
        </Group>
      )}

      {on && (
        <Group title={tr("تحت القسم ده")}>
          <div className="grid grid-cols-2 gap-2 p-2">
            <button type="button" onClick={() => void addBlock("image", sectionKey)} className={cn(appleButton.tinted, "w-full")}>
              <ImageIcon className="size-4" />
              {tr("ضيف صورة")}
            </button>
            <button type="button" onClick={() => void addBlock("banner", sectionKey)} className={cn(appleButton.tinted, "w-full")}>
              <GalleryHorizontalEnd className="size-4" />
              {tr("ضيف بانر")}
            </button>
          </div>
        </Group>
      )}

      {on && (
        <button
          type="button"
          onClick={() => {
            setShown(sectionKey, false);
            navigate("sections");
          }}
          className={cn(appleButton.plain, "mx-0 w-full justify-center text-(--sys-red) hover:bg-(--sys-red)/8")}
        >
          {tr("شيل القسم من الصفحة")}
        </button>
      )}
    </PanelBody>
  );
}

function BlockDetail({ slot }: { slot: HomeSlot }) {
  const { navigate, focusRegion } = useBuilder();
  const { blocks, removeBlock } = useSections();
  const id = isBlockSlot(slot) ? blockIdOf(slot) : "";
  const block = blocks[id];

  if (!block) {
    return (
      <PanelBody>
        <p className="rounded-[14px] bg-card px-4 py-8 text-center text-[15px] text-muted-foreground">{tr("الصورة دي مش موجودة — يمكن اتمسحت.")}</p>
        <button type="button" onClick={() => navigate("sections")} className={cn(appleButton.tinted, "w-full")}>
          {tr("رجوع للأقسام")}
        </button>
      </PanelBody>
    );
  }

  return (
    <PanelBody>
      <div className="flex items-start gap-3 rounded-[18px] bg-card p-3">
        <BlockTile block={block} className="size-14 rounded-[12px]" />
        <div className="min-w-0 flex-1 space-y-2 pt-0.5">
          <p className="text-[13px] leading-[18px] text-muted-foreground">
            {block.kind === "image" ? tr("صورة بتحطها بين أي قسمين في صفحتك.") : tr("بانر بعنوان وزرار بتحطه بين أي قسمين في صفحتك.")}
          </p>
          <button type="button" onClick={() => focusRegion(slot)} className={cn(appleButton.plain, "mx-0 -ms-2 h-8 text-[13px]")}>
            <ScanEye className="size-4" />
            {tr("وريني مكانها")}
          </button>
        </div>
      </div>

      <Group>
        <OrderControls slot={slot} />
      </Group>

      <HomeBlockEditor id={id} block={block} />

      <button
        type="button"
        onClick={async () => {
          if (await removeBlock(slot)) navigate("sections");
        }}
        className={cn(appleButton.plain, "mx-0 w-full justify-center text-(--sys-red) hover:bg-(--sys-red)/8")}
      >
        {block.kind === "image" ? tr("امسح الصورة") : tr("امسح البانر")}
      </button>
    </PanelBody>
  );
}

export default function SectionsPanel() {
  const { section } = useBuilder();
  if (section === "library") return <SectionLibrary />;
  if (isSectionKey(section)) return <SectionDetail sectionKey={section} />;
  if (isBlockSlot(section)) return <BlockDetail slot={section} />;
  return <SectionList />;
}
