import type { StoreThemeId } from "@/constants/store-themes";

// ─── 1. Default ───────────────────────────────────────────────────
function DefaultThemePreview() {
  return (
    <div className="overflow-hidden rounded-xl border bg-white">
      <div className="flex h-7 items-center justify-between border-b bg-white px-2.5">
        <div className="h-3 w-10 rounded-sm bg-blue-500/30" />
        <div className="flex gap-1.5">
          <div className="h-1.5 w-7 rounded-full bg-gray-200" />
          <div className="h-1.5 w-7 rounded-full bg-gray-200" />
        </div>
        <div className="h-5 w-6 rounded-md bg-gray-100" />
      </div>
      <div className="mx-2 mt-2 h-14 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700" />
      <div className="grid grid-cols-3 gap-1.5 p-2">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="space-y-1">
            <div className="aspect-square rounded-xl bg-gray-100" />
            <div className="h-1.5 rounded-full bg-gray-200" />
            <div className="h-1.5 w-2/3 rounded-full bg-blue-400/40" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 2. Riwaq ─────────────────────────────────────────────────────
function RiwaqThemePreview() {
  return (
    <div className="overflow-hidden rounded-xl border bg-[#f2ece1]">
      <div className="flex h-7 items-center justify-between border-b border-[#1d1a16] px-2.5">
        <div className="h-1.5 w-7 rounded-full bg-[#1d1a16]/30" />
        <div className="h-2.5 w-12 bg-[#1d1a16]" />
        <div className="h-1.5 w-7 rounded-full bg-[#1d1a16]/30" />
      </div>
      <div className="grid grid-cols-[1fr_auto] items-end gap-2 px-2.5 pt-2">
        <div className="space-y-1 pb-1">
          <div className="h-2.5 w-4/5 bg-[#1d1a16]" />
          <div className="h-2.5 w-3/5 bg-[#1d1a16]" />
          <div className="mt-1.5 h-2.5 w-8 bg-[#a8432a]" />
        </div>
        <div className="h-14 w-10 rounded-t-full bg-[#d8c7b0]" />
      </div>
      <div className="mt-2 grid grid-cols-3 border-t border-[#d6ccbb]">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="space-y-1 border-s border-[#d6ccbb] p-1.5 first:border-s-0">
            <div className="aspect-[3/4] bg-[#eae3d6]" />
            <div className="h-1 w-3/4 bg-[#1d1a16]/40" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 3. Mada ──────────────────────────────────────────────────────
function MadaThemePreview() {
  return (
    <div className="overflow-hidden rounded-xl border bg-[#f7f7f4]">
      <div className="flex h-7 items-center justify-between bg-white px-2.5">
        <div className="h-2.5 w-10 rounded-full bg-[#123b30]" />
        <div className="flex gap-1">
          <div className="h-1.5 w-6 rounded-full bg-gray-300" />
          <div className="h-1.5 w-6 rounded-full bg-gray-300" />
        </div>
        <div className="h-4 w-8 rounded-full bg-[#123b30]" />
      </div>
      <div className="relative mx-2 mt-2 h-14 overflow-hidden rounded-xl bg-[#2c4a40]">
        <div className="absolute bottom-2 start-2 h-2 w-14 rounded-full bg-white/90" />
        <div className="absolute bottom-2 end-2 h-3 w-8 rounded-full bg-[#d5ee6a]" />
      </div>
      <div className="grid grid-cols-3 gap-1.5 p-2">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="space-y-1">
            <div className="relative aspect-[3/4] rounded-lg bg-[#eceee8]">
              {i === 0 && <div className="absolute start-1 top-1 h-1.5 w-4 rounded-full bg-[#d5ee6a]" />}
            </div>
            <div className="h-1.5 w-3/4 rounded-full bg-gray-300" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 4. Casho Dune ────────────────────────────────────────────────
function DuneThemePreview() {
  return (
    <div className="overflow-hidden rounded-xl border bg-[#f7f7f7]">
      <div className="h-2 bg-[#785c43]" />
      <div className="relative h-16 bg-[#5d5248]">
        <div className="absolute inset-x-2.5 top-1.5 flex items-center justify-between">
          <div className="h-2 w-8 rounded-sm bg-white/90" />
          <div className="flex gap-1">
            <div className="h-1 w-5 rounded-full bg-white/70" />
            <div className="h-1 w-5 rounded-full bg-white/70" />
          </div>
          <div className="size-2 rounded-full bg-white/80" />
        </div>
        <div className="absolute inset-x-0 bottom-2 flex flex-col items-center gap-1">
          <div className="h-2 w-16 bg-white/90" />
          <div className="h-2.5 w-9 rounded-full bg-white" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-1.5 p-2">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <div className="relative aspect-square w-full bg-[#f0eee9]">
              {i === 0 && <div className="absolute start-0 top-0 h-1.5 w-4 bg-[#8b6f47]" />}
            </div>
            <div className="h-1 w-3/4 rounded-full bg-[#2a2a28]/40" />
            <div className="h-1 w-1/3 rounded-full bg-[#5a4a42]/50" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 5. Maximize ──────────────────────────────────────────────────
function MaximizeThemePreview() {
  return (
    <div className="overflow-hidden rounded-xl border bg-white">
      <div className="h-2 bg-gradient-to-l from-[#0b7f6f] to-[#075e52]" />
      <div className="flex items-center gap-1.5 px-2.5 pt-2">
        <div className="h-3 w-6 rounded-sm bg-[#0b7f6f]" />
        <div className="h-2 w-8 rounded-sm bg-[#100f0f]/80" />
        <div className="h-3 flex-1 rounded-sm border border-[#e7e7ea] bg-[#f4f4f5]" />
        <div className="size-2 rounded-full bg-[#100f0f]/70" />
      </div>
      <div className="grid grid-cols-3 gap-1.5 p-2.5 pb-1.5">
        <div className="relative col-span-2 h-12 rounded-md bg-[#171a22]">
          <div className="absolute bottom-2 start-2 h-1.5 w-10 rounded-full bg-white/90" />
          <div className="absolute end-2 top-0 h-4 w-3 rounded-b-full bg-[#b3232c]" />
        </div>
        <div className="h-12 rounded-md bg-[#e3f4f1]" />
      </div>
      <div className="grid grid-cols-4 gap-1.5 px-2.5 pb-2.5">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="flex flex-col gap-1">
            <div className="relative aspect-square rounded-md bg-[#f4f4f5]">
              {i === 1 && <div className="absolute start-0.5 top-0.5 h-1.5 w-3 rounded-sm bg-[#fde7ea]" />}
            </div>
            <div className="h-1 w-3/4 rounded-full bg-[#100f0f]/40" />
            <div className={`h-1 w-1/2 rounded-full ${i === 1 ? "bg-[#d0202e]/70" : "bg-[#100f0f]/60"}`} />
          </div>
        ))}
      </div>
    </div>
  );
}

function CelloThemePreview() {
  return (
    <div className="overflow-hidden rounded-xl border bg-[#f8f8f8]">
      <div className="h-2 bg-[#0a2a6e]" />
      <div className="flex items-center gap-1.5 bg-white px-2.5 py-2">
        <div className="h-2.5 w-7 rounded-sm bg-[#1447e6]" />
        <div className="h-3 flex-1 rounded-sm bg-[#eceef1]" />
        <div className="h-3 w-5 rounded-sm bg-[#fdc500]" />
      </div>
      <div className="h-12 bg-gradient-to-l from-[#0a2a6e] to-[#1447e6]" />
      <div className="grid grid-cols-4 gap-1.5 p-2.5">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="flex flex-col gap-1 rounded-md bg-white p-1">
            <div className="relative aspect-square rounded-sm bg-[#f1f2f4]">
              {i < 2 && <div className={`absolute start-0.5 top-0.5 h-1.5 w-3 rounded-sm ${i === 0 ? "bg-[#d92d20]" : "bg-[#1447e6]"}`} />}
            </div>
            <div className="h-1 w-3/4 rounded-full bg-[#202020]/40" />
            <div className="h-1 w-1/2 rounded-full bg-[#202020]/60" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 7. Casho Medical ─────────────────────────────────────────────
function MedicalThemePreview() {
  return (
    <div className="overflow-hidden rounded-xl border bg-[#f4f8f8]">
      <div className="h-2 bg-[#063c41]" />
      <div className="flex items-center gap-1.5 bg-white px-2.5 py-2">
        <div className="grid size-3 place-items-center rounded-[3px] bg-[#0a6c74]">
          <div className="h-0.5 w-1.5 bg-white" />
        </div>
        <div className="h-3 flex-1 rounded-full border border-[#0a6c74]/30 bg-white" />
        <div className="h-3 w-5 rounded-full bg-[#e3f3f1]" />
      </div>
      <div className="grid grid-cols-3 gap-1.5 px-2.5 pt-2">
        <div className="col-span-2 h-11 rounded-lg bg-gradient-to-l from-[#0a6c74] to-[#0d8f8f]" />
        <div className="h-11 rounded-lg bg-[#063c41]" />
      </div>
      <div className="flex justify-between px-2.5 pt-2">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="size-3.5 rounded-full bg-[#e3f3f1] ring-1 ring-[#0a6c74]/20" />
        ))}
      </div>
      <div className="grid grid-cols-4 gap-1.5 p-2.5">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="flex flex-col gap-1 rounded-md border border-[#d9e6e6] bg-white p-1">
            <div className="relative aspect-square rounded-sm bg-[#eef6f5]">
              {i === 0 && <div className="absolute start-0.5 top-0.5 h-1.5 w-3 rounded-full bg-[#d42a4a]" />}
            </div>
            <div className="h-1 w-3/4 rounded-full bg-[#0f2a2e]/40" />
            <div className="h-1.5 w-full rounded-full bg-[#0a6c74]" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 8. Casho Gym ─────────────────────────────────────────────────
function GymThemePreview() {
  return (
    <div className="overflow-hidden rounded-xl border bg-[#0b0b0d]">
      <div className="h-1.5 bg-[#e10600]" />
      <div className="flex items-center justify-between px-2.5 py-1.5">
        <div className="h-2 w-8 -skew-x-12 bg-white/90" />
        <div className="h-2.5 w-5 -skew-x-12 bg-[#e10600]" />
      </div>
      <div className="relative grid h-16 grid-cols-2 items-center gap-2 overflow-hidden px-2.5">
        <div className="space-y-1">
          <div className="h-2.5 w-full rounded-[1px] bg-[#f5f3ef]" />
          <div className="h-2.5 w-2/3 rounded-[1px] bg-[#f5f3ef]" />
          <div className="mt-1 h-2 w-7 -skew-x-12 bg-[#e10600]" />
        </div>
        <div className="relative h-full">
          <div className="absolute inset-y-[-4px] start-1/3 end-[20%] -skew-x-12 bg-[#e10600]" />
          <div className="absolute inset-x-2 top-1.5 bottom-1.5 rounded-[2px] bg-[#ecebe7]" />
        </div>
      </div>
      <div className="h-2 -rotate-1 scale-105 bg-[#e10600]" />
      <div className="grid grid-cols-4 gap-1.5 p-2.5">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="flex flex-col gap-1 rounded-[2px] border border-white/10 bg-[#151518]">
            <div className="aspect-square bg-[#ecebe7]" />
            <div className="mx-1 h-1 rounded-full bg-white/40" />
            <div className="mx-1 mb-1 h-1.5 -skew-x-12 bg-[#e10600]" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 9. Casho Market ──────────────────────────────────────────────
function MarketThemePreview() {
  const aisles = ["#34c759", "#ff9230", "#0088ff", "#ff383c"];
  return (
    <div className="relative overflow-hidden rounded-xl border bg-white">
      <div className="mx-2 mt-1.5 flex items-center justify-between rounded-full bg-[#f5f5f7] px-2 py-1">
        <div className="h-1.5 w-7 rounded-full bg-[#1d1d1f]" />
        <div className="size-2.5 rounded-full bg-[#f26a00]" />
      </div>
      <div className="mx-2 mt-1.5 h-12 rounded-[10px] bg-[#1d1d1f] p-2">
        <div className="h-2 w-1/2 rounded-full bg-white/90" />
        <div className="mt-1 h-2 w-8 rounded-full bg-[#f26a00]" />
      </div>
      <div className="flex justify-between gap-1.5 px-2.5 pt-1.5">
        {aisles.map((c) => (
          <div key={c} className="aspect-square flex-1 rounded-[6px]" style={{ background: c }} />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-1.5 p-2">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="relative rounded-[7px] bg-[#f5f5f7] p-1">
            <div className="aspect-square rounded-[5px] bg-white" />
            <div className="absolute bottom-3 end-1.5 size-2.5 rounded-full bg-[#f26a00]" />
            <div className="mt-1 h-1 w-3/4 rounded-full bg-[#1d1d1f]/40" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 10. Casho Stage ──────────────────────────────────────────────
function StageThemePreview() {
  return (
    <div className="relative overflow-hidden rounded-xl border bg-white">
      <div className="flex h-3.5 items-center justify-center gap-1.5 bg-[#fbfbfd]/90 px-2">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-[3px] w-3 rounded-full bg-[#1d1d1f]/45" />
        ))}
      </div>
      <div className="flex flex-col items-center bg-[#f5f5f7] px-2 pt-2">
        <div className="h-2.5 w-2/5 rounded-full bg-[#1d1d1f]" />
        <div className="mt-1 h-1 w-1/3 rounded-full bg-[#1d1d1f]/35" />
        <div className="mt-1.5 flex gap-1">
          <div className="h-2 w-6 rounded-full bg-[#0071e3]" />
          <div className="h-2 w-6 rounded-full border border-[#0071e3]" />
        </div>
        <div className="mt-1.5 h-6 w-1/2 rounded-t-[8px] bg-white shadow-[0_-4px_10px_rgba(0,0,0,.06)]" />
      </div>
      <div className="grid grid-cols-2 gap-1 p-1">
        <div className="flex h-11 flex-col items-center rounded-[6px] bg-black pt-1.5">
          <div className="h-1.5 w-1/2 rounded-full bg-white/90" />
          <div className="mt-1 h-1 w-1/3 rounded-full bg-[#2997ff]" />
        </div>
        <div className="flex h-11 flex-col items-center rounded-[6px] bg-[#f5f5f7] pt-1.5">
          <div className="h-1.5 w-1/2 rounded-full bg-[#1d1d1f]" />
          <div className="mt-1 h-1 w-1/3 rounded-full bg-[#0071e3]" />
        </div>
      </div>
    </div>
  );
}

// ─── 11. Casho Qirat ──────────────────────────────────────────────
function QiratThemePreview() {
  return (
    <div className="relative overflow-hidden rounded-xl border bg-[#fbf9f5]">
      <div className="h-2 bg-[#16120e]" />
      <div className="flex h-6 items-center justify-between border-b border-[#e6dccd] px-2.5">
        <div className="h-1 w-6 rounded-full bg-[#1f1a14]/25" />
        <div className="h-1.5 w-12 rounded-full bg-[#1f1a14]" />
        <div className="flex gap-1">
          <div className="size-1.5 rounded-full bg-[#1f1a14]/40" />
          <div className="size-1.5 rounded-full bg-[#1f1a14]/40" />
        </div>
      </div>
      <div className="relative mx-2 mt-2 flex h-12 flex-col items-center justify-end bg-gradient-to-t from-[#2a2117] to-[#8a7458] pb-1.5">
        <div className="h-1.5 w-1/3 rounded-full bg-white/90" />
        <div className="mt-1 flex items-center gap-1">
          <div className="h-px w-3 bg-[#d8bd8a]" />
          <div className="size-1 rotate-45 bg-[#d8bd8a]" />
          <div className="h-px w-3 bg-[#d8bd8a]" />
        </div>
      </div>
      <div className="flex justify-center gap-2 pt-2">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="size-4 rounded-full bg-[#efe8dd] ring-1 ring-[#b08d57] ring-offset-1 ring-offset-[#fbf9f5]" />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-1.5 p-2">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="flex flex-col items-center gap-0.5">
            <div className="aspect-[3/4] w-full bg-[radial-gradient(circle_at_50%_40%,#ffffff,#efe8dd)]" />
            <div className="h-1 w-2/3 rounded-full bg-[#1f1a14]/40" />
            <div className="h-1 w-1/3 rounded-full bg-[#b08d57]" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 12. Casho Arena ──────────────────────────────────────────────
function ArenaThemePreview() {
  return (
    <div className="relative flex overflow-hidden rounded-xl border bg-[#080512] bg-[radial-gradient(circle_at_20%_0%,rgba(168,85,247,0.3),transparent_60%)]">
      <div className="flex w-1/4 flex-col gap-1 border-e border-[#a855f7]/20 bg-[#0c0719] p-1.5">
        <div className="mb-1 size-3 rounded-[4px] bg-gradient-to-br from-[#a855f7] to-[#e879f9]" />
        {[0, 1, 2].map((i) => (
          <div key={i} className={`h-2 rounded-[3px] ${i === 0 ? "bg-[#a855f7]/40" : "bg-white/10"}`} />
        ))}
      </div>
      <div className="flex-1 p-1.5">
        <div className="flex h-11 flex-col justify-center gap-1 rounded-lg bg-gradient-to-br from-[#2a0b5e] via-[#3d1187] to-[#6d24d6] px-2">
          <div className="h-1.5 w-2/3 rounded-full bg-white/90" />
          <div className="h-1.5 w-1/2 rounded-full bg-[#f0abfc]" />
          <div className="mt-0.5 h-1.5 w-6 rounded-full bg-white" />
        </div>
        <div className="mt-1.5 grid grid-cols-3 gap-1">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-md border border-[#a855f7]/20 bg-[#1e1036] p-1">
              <div className="size-2.5 rounded-[3px] bg-gradient-to-br from-[#f97316] to-[#e879f9]" />
              <div className="mt-1 h-1 w-3/4 rounded-full bg-white/60" />
              <div className="mt-0.5 h-1 w-1/2 rounded-full bg-[#f0abfc]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── 13. Casho Bunn ───────────────────────────────────────────────
function BunnThemePreview() {
  return (
    <div className="relative overflow-hidden rounded-xl border bg-[#f6f1e8]">
      <div className="h-2 bg-[#1d130d]" />
      <div className="flex h-6 items-center justify-between border-b border-[#e2d5c2] px-2.5">
        <div className="h-1.5 w-10 rounded-full bg-[#2b1a12]" />
        <div className="flex gap-1">
          <div className="h-1 w-5 rounded-full bg-[#2b1a12]/25" />
          <div className="h-1 w-5 rounded-full bg-[#2b1a12]/25" />
        </div>
        <div className="h-3 w-7 rounded-full bg-[#2b1a12]" />
      </div>
      <div className="grid grid-cols-[1fr_auto] items-center gap-2 px-2.5 py-2">
        <div className="space-y-1">
          <div className="h-1 w-8 rounded-full bg-[#c4813e]" />
          <div className="h-2 w-4/5 rounded-full bg-[#2b1a12]" />
          <div className="h-2 w-3/5 rounded-full bg-[#2b1a12]" />
          <div className="mt-1 h-2.5 w-9 rounded-full bg-[#2b1a12]" />
        </div>
        <div className="relative grid size-12 place-items-center rounded-full border border-dashed border-[#c4813e]">
          <div className="size-9 rounded-full bg-[radial-gradient(circle_at_40%_35%,#c08a5a,#3a2214_70%)] ring-2 ring-[#efe6d8]" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-1.5 px-2 pb-2">
        {[1, 3, 5].map((lvl) => (
          <div key={lvl} className="space-y-0.5 rounded-md bg-[#efe6d8] p-1">
            <div className="aspect-square rounded-[4px] bg-[#e2d5c2]" />
            <div className="h-1 w-3/4 rounded-full bg-[#2b1a12]/50" />
            <div className="flex gap-0.5">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className={`h-1 flex-1 rounded-full ${i <= lvl ? "bg-[#6b4126]" : "bg-[#2b1a12]/15"}`} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 14. Casho Marsam ─────────────────────────────────────────────
function MarsamThemePreview() {
  return (
    <div className="relative overflow-hidden rounded-xl border bg-[#f2f1ed] bg-[radial-gradient(circle,#11111322_0.8px,transparent_1px)] bg-[length:7px_7px]">
      <div className="flex h-6 items-center justify-between border-b border-[#dcdad3] bg-white px-2.5">
        <div className="h-1.5 w-9 rounded-full bg-[#111113]" />
        <div className="flex gap-1">
          <div className="h-1 w-5 rounded-full bg-[#111113]/25" />
          <div className="h-1 w-5 rounded-full bg-[#111113]/25" />
        </div>
        <div className="h-3 w-7 rounded-[4px] bg-[#2f5bff]" />
      </div>
      <div className="grid grid-cols-[1fr_auto] items-center gap-2 px-2.5 py-2">
        <div className="relative space-y-1 p-1 outline outline-1 outline-[#2f5bff]">
          <div className="h-2 w-4/5 rounded-full bg-[#111113]" />
          <div className="h-2 w-3/5 rounded-full bg-[#111113]" />
          {["-top-[3px] -start-[3px]", "-top-[3px] -end-[3px]", "-bottom-[3px] -start-[3px]", "-bottom-[3px] -end-[3px]"].map((p) => (
            <div key={p} className={`absolute size-1.5 border border-[#2f5bff] bg-white ${p}`} />
          ))}
        </div>
        <div className="relative h-12 w-10 bg-white shadow-sm">
          <div className="absolute inset-1 bg-[linear-gradient(135deg,#2f5bff,#ff4fa3)]" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-1.5 px-2 pb-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-0.5">
            <div className="h-0.5 w-1/2 rounded-full bg-[#111113]/30" />
            <div className="relative aspect-[3/4] bg-white">
              <div className="absolute inset-x-0 -bottom-1 mx-auto h-1.5 w-6 rounded-[2px] bg-[#2f5bff]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 15. Casho Hendam ─────────────────────────────────────────────
function HendamThemePreview() {
  return (
    <div className="relative overflow-hidden rounded-xl border bg-white">
      <div className="h-2 bg-[#efece7]" />
      <div className="relative h-16 bg-gradient-to-br from-[#d9d3ca] via-[#b9aa98] to-[#7c6d5f]">
        <div className="absolute inset-x-2.5 top-1.5 flex items-center justify-between">
          <div className="h-1 w-6 rounded-full bg-white/70" />
          <div className="h-1.5 w-9 rounded-full bg-white" />
          <div className="h-1 w-6 rounded-full bg-white/70" />
        </div>
        <div className="absolute bottom-2 start-2.5 space-y-1">
          <div className="h-1.5 w-12 rounded-full bg-white" />
          <div className="h-2.5 w-8 rounded-full bg-white/90" />
        </div>
        <div className="absolute bottom-2 end-2 w-7 space-y-0.5 rounded-[2px] bg-white p-0.5">
          <div className="aspect-[3/4] bg-[#e9e4dc]" />
          <div className="h-0.5 w-3/4 rounded-full bg-[#26313b]/40" />
        </div>
      </div>
      <div className="grid grid-cols-4 gap-1 px-2 pt-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-0.5">
            <div className="aspect-[3/4] bg-[#ebe7e1]" />
            <div className="h-0.5 w-2/3 rounded-full bg-[#26313b]/40" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-1.5 p-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="relative space-y-0.5">
            <div className="aspect-[3/4] bg-[#f3f2ef]" />
            {i !== 1 && <div className={`absolute end-0.5 top-0.5 h-1.5 w-3 ${i === 0 ? "bg-[#f3d9cf]" : "bg-[#26313b]"}`} />}
            <div className="h-1 w-3/4 rounded-full bg-[#26313b]/45" />
            <div className="h-1 w-1/3 rounded-full bg-[#b4553a]" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 16. Casho Farha ──────────────────────────────────────────────
function FarhaThemePreview() {
  return (
    <div className="relative overflow-hidden rounded-xl border bg-[#fffaf6]">
      <div className="h-2 bg-[#b81f43]" />
      <div className="flex items-center justify-between px-2.5 pt-1.5">
        <div className="h-1.5 w-8 rounded-full bg-[#3b1426]" />
        <div className="h-1 w-10 rounded-full bg-[#3b1426]/25" />
      </div>
      <div className="grid grid-cols-2 items-center gap-2 px-2.5 py-2">
        <div className="space-y-1">
          <div className="h-1 w-6 rounded-full bg-[#b81f43]/70" />
          <div className="h-2 w-14 rounded-full bg-[#3b1426]" />
          <div className="h-2 w-10 rounded-full bg-[#3b1426]" />
          <div className="mt-1 h-2.5 w-9 rounded-full bg-[#3b1426]" />
        </div>
        <div className="relative h-14 overflow-hidden rounded-md bg-gradient-to-br from-[#f6d9d6] to-[#e9b9bf]">
          <div className="absolute inset-y-0 start-[22%] w-1.5 bg-[#b81f43]" />
          <div className="absolute inset-x-0 top-[26%] h-1.5 bg-[#b81f43]" />
          <div className="absolute start-[12%] top-[14%] h-2.5 w-4 rounded-full border-2 border-[#b81f43]" />
        </div>
      </div>
      <div className="grid grid-cols-4 gap-1.5 px-2.5 pb-2.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="relative">
            <div className="aspect-square rounded-[4px] bg-[#fbf0ec]" />
            <div className="absolute end-0.5 top-0.5 h-1.5 w-3 rounded-[2px] border border-[#3b1426]/20 bg-white" />
            <div className="mt-0.5 h-0.5 w-2/3 rounded-full bg-[#3b1426]/40" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 17. Casho Nesma ──────────────────────────────────────────────
function NesmaThemePreview() {
  return (
    <div className="relative overflow-hidden rounded-xl border bg-[#fbf8f3]">
      <div className="flex items-center justify-between px-2.5 pt-2">
        <div className="h-1.5 w-8 rounded-full bg-[#1f4568]" />
        <div className="flex gap-1">
          <div className="h-1 w-5 rounded-full bg-[#1c3550]/25" />
          <div className="h-1 w-5 rounded-full bg-[#1c3550]/25" />
        </div>
      </div>
      <div className="px-2.5 pt-1.5">
        <div className="relative h-11 overflow-hidden rounded-md bg-gradient-to-l from-[#cfe0ea] to-[#eef4f7]">
          <div className="absolute start-2 top-2 h-1.5 w-10 rounded-full bg-[#1f4568]" />
          <div className="absolute start-2 top-[1.15rem] h-1 w-7 rounded-full bg-[#1f4568]/50" />
          <div className="absolute start-2 bottom-1.5 h-2 w-6 rounded-full bg-[#1f4568]" />
          <div className="absolute end-2 bottom-0 h-7 w-6 rounded-t-md bg-white/80" />
        </div>
      </div>
      <div className="px-2.5 pt-1.5">
        <div className="h-1.5 w-8 rounded-full bg-[#1c3550]" />
        <svg viewBox="0 0 24 6" className="mt-0.5 h-1.5 w-5 fill-none stroke-[#d29a3a]" strokeWidth={1.5} strokeLinecap="round">
          <path d="M1 4 C 5 1, 8 1, 12 3 S 19 5, 23 2" />
        </svg>
      </div>
      <div className="grid grid-cols-4 gap-1.5 px-2.5 pt-1.5 pb-2.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i}>
            <div className="aspect-square rounded-[4px] bg-[#f4eee5] ring-1 ring-[#e6dfd3]" />
            <div className="mt-0.5 h-0.5 w-2/3 rounded-full bg-[#1c3550]/40" />
            <div className="mt-0.5 h-1.5 rounded-full border border-[#1c3550]/30" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 18. Casho Mawj ───────────────────────────────────────────────
function MawjThemePreview() {
  return (
    <div className="relative overflow-hidden rounded-xl border bg-[#fdf9f3]">
      <div className="flex items-center justify-between px-2.5 pt-2">
        <div className="flex items-center gap-1">
          <div className="size-2.5 rounded-full bg-[#e2eef4] ring-1 ring-[#234a6e]/30" />
          <div className="h-1.5 w-6 rounded-full bg-[#234a6e]" />
        </div>
        <div className="flex gap-1">
          <div className="h-1 w-4 rounded-full bg-[#16324d]/25" />
          <div className="h-1 w-4 rounded-full bg-[#16324d]/25" />
        </div>
      </div>
      <div className="relative mt-1.5 bg-gradient-to-b from-[#e2eef4] to-[#d3e6f0] px-2.5 pt-1.5 pb-3">
        <div className="relative h-10 overflow-hidden rounded-md bg-gradient-to-l from-[#9cc2d8] via-[#cfe1ea] to-[#f4e3cf]">
          <div className="absolute start-2 top-2 h-1.5 w-9 rounded-full bg-[#234a6e]" />
          <div className="absolute start-2 bottom-1.5 h-2 w-6 rounded-full bg-[#234a6e]" />
        </div>
        <svg viewBox="0 0 100 8" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-px h-2 w-full fill-[#fdf9f3]">
          <path d="M0 5 C 12 1, 25 1, 37 4 S 62 8, 75 4 S 92 1, 100 3 V8 H0 Z" />
        </svg>
      </div>
      <div className="grid grid-cols-3 gap-1.5 px-2.5 pt-1">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-[3px] bg-white p-0.5 shadow-sm ring-1 ring-[#e9e0d3]">
            <div className="aspect-[3/2] rounded-[2px] bg-[#e2eef4]" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-1.5 px-2.5 pt-1.5 pb-2.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-[4px] bg-white p-0.5 ring-1 ring-[#e9e0d3]">
            <div className="aspect-square rounded-[3px] bg-[#f4ece0]" />
            <div className="mt-0.5 h-0.5 w-2/3 rounded-full bg-[#16324d]/40" />
            <div className="mt-0.5 h-1.5 rounded-full bg-[#234a6e]" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 19. Casho Beit ───────────────────────────────────────────────
function BeitThemePreview() {
  return (
    <div className="relative overflow-hidden rounded-xl border bg-[#f5efe6]">
      <div className="relative h-14 bg-gradient-to-br from-[#c9b49a] via-[#a88a6b] to-[#5b4433]">
        <div className="absolute inset-x-2.5 top-2 flex items-center justify-between">
          <div className="h-1.5 w-7 rounded-full bg-[#f6efe4]" />
          <div className="flex gap-1">
            <div className="h-1 w-4 rounded-full bg-[#f6efe4]/60" />
            <div className="h-1 w-4 rounded-full bg-[#f6efe4]/60" />
          </div>
        </div>
        <div className="absolute start-2.5 bottom-2 h-1.5 w-12 rounded-full bg-[#f6efe4]" />
        <div className="absolute start-2.5 bottom-4.5 h-1 w-8 rounded-full bg-[#f6efe4]/70" />
        <div className="absolute end-6 top-6 size-1.5 rounded-full bg-white ring-2 ring-white/40" />
        <div className="absolute end-2 bottom-2 h-2.5 w-7 rounded-[2px] bg-[#fbf8f3]" />
      </div>
      <div className="grid grid-cols-3 grid-rows-2 gap-1 px-2.5 pt-1.5">
        <div className="row-span-2 rounded-[2px] bg-[#8c7259]" />
        <div className="h-5 rounded-[2px] bg-[#b59d82]" />
        <div className="h-5 rounded-[2px] bg-[#6e5744]" />
        <div className="h-5 rounded-[2px] bg-[#cdb79c]" />
        <div className="h-5 rounded-[2px] bg-[#9a7c60]" />
      </div>
      <div className="grid grid-cols-4 gap-1.5 px-2.5 pt-1.5 pb-2.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i}>
            <div className="aspect-[4/3] rounded-[2px] bg-[#efe7db] ring-1 ring-[#ddd2c2]" />
            <div className="mt-0.5 h-0.5 w-2/3 rounded-full bg-[#2a1f17]/40" />
            <div className="mt-0.5 h-0.5 w-1/3 rounded-full bg-[#a0683a]" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 20. Casho Waraq ──────────────────────────────────────────────
function WaraqThemePreview() {
  return (
    <div className="relative overflow-hidden rounded-xl border bg-[#fbf8f1]">
      <div className="flex items-center justify-between border-b-2 border-double border-[#d9412b]/50 px-2.5 py-1.5">
        <div className="h-1.5 w-7 rounded-full bg-[#23367a]" />
        <div className="flex gap-1">
          <div className="h-1 w-4 rounded-full bg-[#1b2540]/30" />
          <div className="h-1 w-4 rounded-full bg-[#1b2540]/30" />
        </div>
      </div>
      <div className="relative mx-2.5 mt-1.5 grid h-12 grid-cols-2 rounded-[3px] bg-white shadow-sm ring-1 ring-[#e3dccb]">
        <div className="flex flex-col justify-center gap-1 border-e border-[#e3dccb] bg-[repeating-linear-gradient(#fff_0_5px,#dfe6f3_5px_6px)] ps-3">
          <div className="h-1.5 w-3/4 rounded-full bg-[#1b2540]" />
          <div className="h-1 w-1/2 rounded-full bg-[#f2cf5b]" />
          <div className="mt-0.5 h-2 w-8 rounded-[3px] bg-[#23367a]" />
        </div>
        <div className="relative p-1.5">
          <div className="h-full rounded-[2px] bg-[#d7e0ef]" />
          <div className="absolute -top-0.5 start-3 h-1.5 w-4 -rotate-6 bg-[#f2cf5b]/80" />
        </div>
        <div className="absolute inset-y-1 start-1/2 flex -translate-x-1/2 flex-col justify-between">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-0.5 w-2 rounded-full bg-[#9aa0ae]" />
          ))}
        </div>
      </div>
      <div className="grid grid-cols-4 gap-1.5 px-2.5 pt-2">
        {["#fde68a", "#bfdbfe", "#fecaca", "#bbf7d0"].map((c, i) => (
          <div key={c} className="aspect-square rounded-[2px] shadow-sm" style={{ background: c, rotate: `${[-3, 2, -1.5, 3][i]}deg` }} />
        ))}
      </div>
      <div className="grid grid-cols-4 gap-1.5 px-2.5 pt-1.5 pb-2.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-[3px] border-t-2 border-[#d9412b]/70 bg-white p-0.5 ring-1 ring-[#e3dccb]">
            <div className="aspect-square rounded-[2px] bg-[#f2ede1]" />
            <div className="mt-0.5 h-0.5 w-2/3 rounded-full bg-[#1b2540]/40" />
            <div className="mt-0.5 h-0.5 w-1/3 rounded-full bg-[#23367a]" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 21. Casho Clothes ────────────────────────────────────────────
function ClothesThemePreview() {
  return (
    <div className="relative overflow-hidden rounded-xl border bg-white">
      <div className="flex h-2 items-center gap-2 overflow-hidden bg-[#111] px-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-0.5 w-6 shrink-0 rounded-full bg-white/70" />
        ))}
      </div>
      <div className="flex items-center justify-between px-2.5 py-1.5">
        <div className="h-1.5 w-7 rounded-full bg-[#111]" />
        <div className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-1 w-4 rounded-full bg-[#111]/30" />
          ))}
        </div>
        <div className="flex gap-1">
          <div className="size-1.5 rounded-full bg-[#111]/40" />
          <div className="size-1.5 rounded-full bg-[#111]/40" />
        </div>
      </div>
      <div className="relative mx-2.5 h-12 overflow-hidden rounded-[6px] bg-gradient-to-t from-[#2b2b2b] to-[#8a8a86]">
        <div className="absolute start-2 bottom-2 flex flex-col gap-1">
          <div className="h-2 w-14 rounded-full bg-white" />
          <div className="h-2 w-8 rounded-full bg-[#ff4d2e]" />
        </div>
        <div className="absolute end-2 bottom-2 flex gap-0.5">
          <div className="h-0.5 w-3 rounded-full bg-white" />
          <div className="h-0.5 w-3 rounded-full bg-white/40" />
          <div className="h-0.5 w-3 rounded-full bg-white/40" />
        </div>
      </div>
      <div className="flex justify-center gap-1.5 px-2.5 pt-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="size-4 rounded-full bg-[#f3f3f1] ring-1 ring-[#ff4d2e] ring-offset-1" />
        ))}
      </div>
      <div className="grid grid-cols-4 gap-1.5 px-2.5 pt-2 pb-2.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i}>
            <div className="relative aspect-[3/4] rounded-[4px] bg-[#f3f3f1]">
              {i < 2 && <div className="absolute start-0.5 top-0.5 h-1 w-2.5 rounded-full bg-[#ff4d2e]" />}
              <div className="absolute inset-x-0.5 bottom-0.5 flex justify-center gap-0.5">
                {[0, 1, 2].map((j) => (
                  <div key={j} className="h-1 w-1.5 rounded-[1px] bg-white" />
                ))}
              </div>
            </div>
            <div className="mt-0.5 h-0.5 w-2/3 rounded-full bg-[#111]/40" />
            <div className="mt-0.5 h-0.5 w-1/3 rounded-full bg-[#111]" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 22. Casho Warsha ─────────────────────────────────────────────
function WarshaThemePreview() {
  return (
    <div className="relative overflow-hidden rounded-xl border bg-[#f4f5f3]">
      <div className="flex items-center gap-2 bg-[#171b1f] px-2.5 py-1.5">
        <div className="h-1.5 w-7 rounded-[1px] bg-white" />
        <div className="flex h-2.5 flex-1 items-center justify-end overflow-hidden rounded-[2px] bg-white">
          <div className="h-full w-3 bg-[#ffb000]" />
        </div>
        <div className="size-1.5 rounded-[1px] bg-white/60" />
      </div>
      <div className="relative h-14 bg-gradient-to-t from-[#101315] to-[#5d656b]">
        <div className="absolute start-2.5 top-3 h-2 w-16 rounded-[1px] bg-white" />
        <div className="absolute start-2.5 top-6.5 h-1 w-10 rounded-[1px] bg-white/60" />
      </div>
      <div className="relative mx-2.5 -mt-4 flex items-center gap-1 rounded-[3px] bg-[#171b1f] p-1.5 ring-1 ring-white/20 ring-inset">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-3 flex-1 rounded-[2px] bg-white/90" />
        ))}
        <div className="h-3 w-5 rounded-[2px] bg-[#ffb000]" />
      </div>
      <div className="grid grid-cols-4 gap-1.5 p-2.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-[3px] border border-[#d9dcd8] bg-white p-1">
            <div className="relative aspect-square rounded-[2px] bg-[#e9ebe8]">
              {i < 2 && <div className="absolute start-0.5 bottom-0.5 h-1 w-2.5 rounded-[1px] bg-[#2f8a4f]" />}
            </div>
            <div className="mt-1 h-0.5 w-3/4 bg-[#171b1f]/60" />
            <div className="mt-0.5 h-px w-full bg-[#171b1f]/15" />
            <div className="mt-1 flex items-center justify-between">
              <div className="h-1 w-1/3 bg-[#171b1f]" />
              <div className="size-1.5 rounded-[1px] bg-[#ffb000]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
/** Schematic thumbnail of each theme (no images, so it renders instantly). */
export const THEME_PREVIEWS: Record<StoreThemeId, React.FC> = {
  default: DefaultThemePreview,
  riwaq: RiwaqThemePreview,
  mada: MadaThemePreview,
  dune: DuneThemePreview,
  maximize: MaximizeThemePreview,
  cello: CelloThemePreview,
  medical: MedicalThemePreview,
  gym: GymThemePreview,
  market: MarketThemePreview,
  stage: StageThemePreview,
  qirat: QiratThemePreview,
  arena: ArenaThemePreview,
  bunn: BunnThemePreview,
  marsam: MarsamThemePreview,
  hendam: HendamThemePreview,
  farha: FarhaThemePreview,
  nesma: NesmaThemePreview,
  mawj: MawjThemePreview,
  beit: BeitThemePreview,
  waraq: WaraqThemePreview,
  clothes: ClothesThemePreview,
  warsha: WarshaThemePreview,
};
