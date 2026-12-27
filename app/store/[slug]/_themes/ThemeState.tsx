"use client";

// Loading / not-found boundaries are server files that don't know the store,
// but they render inside the store layout, so the active theme is in context.
// This picks the matching theme's state screen. Only state components are
// imported here, so other themes' pages never reach the client bundle.

import { isThemePresetId, type ThemePresetId } from "@/types/store-theme.types";
import { useOptionalStoreTheme } from "../_context/StoreThemeContext";
import {
  CategoriesSkeleton,
  ClassicNotFound,
  HomeSkeleton,
  ListingSkeleton,
  PageSkeleton,
  ProductGridPageSkeleton,
  ProductSkeleton,
} from "./classic/states";
import {
  RiwaqCategoriesSkeleton,
  RiwaqGridPageSkeleton,
  RiwaqHomeSkeleton,
  RiwaqListingSkeleton,
  RiwaqNotFound,
  RiwaqPageSkeleton,
  RiwaqProductSkeleton,
} from "./riwaq/states";
import {
  MadaCategoriesSkeleton,
  MadaGridPageSkeleton,
  MadaHomeSkeleton,
  MadaListingSkeleton,
  MadaNotFound,
  MadaPageSkeleton,
  MadaProductSkeleton,
} from "./mada/states";
import {
  DuneCategoriesSkeleton,
  DuneGridPageSkeleton,
  DuneHomeSkeleton,
  DuneListingSkeleton,
  DuneNotFound,
  DunePageSkeleton,
  DuneProductSkeleton,
} from "./dune/states";
import {
  MaxCategoriesSkeleton,
  MaxGridPageSkeleton,
  MaxHomeSkeleton,
  MaxListingSkeleton,
  MaxNotFound,
  MaxPageSkeleton,
  MaxProductSkeleton,
} from "./maximize/states";
import {
  CelloCategoriesSkeleton,
  CelloGridPageSkeleton,
  CelloHomeSkeleton,
  CelloListingSkeleton,
  CelloNotFound,
  CelloPageSkeleton,
  CelloProductSkeleton,
} from "./cello/states";
import {
  MedicalCategoriesSkeleton,
  MedicalGridPageSkeleton,
  MedicalHomeSkeleton,
  MedicalListingSkeleton,
  MedicalNotFound,
  MedicalPageSkeleton,
  MedicalProductSkeleton,
} from "./medical/states";
import {
  GymCategoriesSkeleton,
  GymGridPageSkeleton,
  GymHomeSkeleton,
  GymListingSkeleton,
  GymNotFound,
  GymPageSkeleton,
  GymProductSkeleton,
} from "./gym/states";
import {
  MarketCategoriesSkeleton,
  MarketGridPageSkeleton,
  MarketHomeSkeleton,
  MarketListingSkeleton,
  MarketNotFound,
  MarketPageSkeleton,
  MarketProductSkeleton,
} from "./market/states";
import {
  StageCategoriesSkeleton,
  StageGridPageSkeleton,
  StageHomeSkeleton,
  StageListingSkeleton,
  StageNotFound,
  StagePageSkeleton,
  StageProductSkeleton,
} from "./stage/states";
import {
  QiratCategoriesSkeleton,
  QiratGridPageSkeleton,
  QiratHomeSkeleton,
  QiratListingSkeleton,
  QiratNotFound,
  QiratPageSkeleton,
  QiratProductSkeleton,
} from "./qirat/states";
import {
  ArenaCategoriesSkeleton,
  ArenaGameSkeleton,
  ArenaHomeSkeleton,
  ArenaListingSkeleton,
  ArenaNotFound,
  ArenaPageSkeleton,
  ArenaProductSkeleton,
} from "./arena/states";
import {
  BunnCategoriesSkeleton,
  BunnGridPageSkeleton,
  BunnHomeSkeleton,
  BunnListingSkeleton,
  BunnNotFound,
  BunnPageSkeleton,
  BunnProductSkeleton,
} from "./bunn/states";
import {
  MarsamCategoriesSkeleton,
  MarsamGridPageSkeleton,
  MarsamHomeSkeleton,
  MarsamListingSkeleton,
  MarsamNotFound,
  MarsamPageSkeleton,
  MarsamProductSkeleton,
} from "./marsam/states";
import {
  HendamCategoriesSkeleton,
  HendamGridPageSkeleton,
  HendamHomeSkeleton,
  HendamListingSkeleton,
  HendamNotFound,
  HendamPageSkeleton,
  HendamProductSkeleton,
} from "./hendam/states";
import {
  FarhaCategoriesSkeleton,
  FarhaGridPageSkeleton,
  FarhaHomeSkeleton,
  FarhaListingSkeleton,
  FarhaNotFound,
  FarhaPageSkeleton,
  FarhaProductSkeleton,
} from "./farha/states";
import {
  NesmaCategoriesSkeleton,
  NesmaGridPageSkeleton,
  NesmaHomeSkeleton,
  NesmaListingSkeleton,
  NesmaNotFound,
  NesmaPageSkeleton,
  NesmaProductSkeleton,
} from "./nesma/states";
import {
  MawjCategoriesSkeleton,
  MawjGridPageSkeleton,
  MawjHomeSkeleton,
  MawjListingSkeleton,
  MawjNotFound,
  MawjPageSkeleton,
  MawjProductSkeleton,
} from "./mawj/states";
import {
  BeitCategoriesSkeleton,
  BeitGridPageSkeleton,
  BeitHomeSkeleton,
  BeitListingSkeleton,
  BeitNotFound,
  BeitPageSkeleton,
  BeitProductSkeleton,
} from "./beit/states";
import {
  WaraqCategoriesSkeleton,
  WaraqGridPageSkeleton,
  WaraqHomeSkeleton,
  WaraqListingSkeleton,
  WaraqNotFound,
  WaraqPageSkeleton,
  WaraqProductSkeleton,
} from "./waraq/states";
import {
  ClothesCategoriesSkeleton,
  ClothesGridPageSkeleton,
  ClothesHomeSkeleton,
  ClothesListingSkeleton,
  ClothesNotFound,
  ClothesPageSkeleton,
  ClothesProductSkeleton,
} from "./clothes/states";
import {
  WarshaCategoriesSkeleton,
  WarshaGridPageSkeleton,
  WarshaHomeSkeleton,
  WarshaListingSkeleton,
  WarshaNotFound,
  WarshaPageSkeleton,
  WarshaProductSkeleton,
} from "./warsha/states";

type StateKind = "home" | "listing" | "product" | "page" | "categories" | "grid" | "not-found";

const STATES: Record<ThemePresetId, Record<StateKind, React.ComponentType>> = {
  default: {
    home: HomeSkeleton,
    listing: ListingSkeleton,
    product: ProductSkeleton,
    page: PageSkeleton,
    categories: CategoriesSkeleton,
    grid: ProductGridPageSkeleton,
    "not-found": ClassicNotFound,
  },
  riwaq: {
    home: RiwaqHomeSkeleton,
    listing: RiwaqListingSkeleton,
    product: RiwaqProductSkeleton,
    page: RiwaqPageSkeleton,
    categories: RiwaqCategoriesSkeleton,
    grid: RiwaqGridPageSkeleton,
    "not-found": RiwaqNotFound,
  },
  mada: {
    home: MadaHomeSkeleton,
    listing: MadaListingSkeleton,
    product: MadaProductSkeleton,
    page: MadaPageSkeleton,
    categories: MadaCategoriesSkeleton,
    grid: MadaGridPageSkeleton,
    "not-found": MadaNotFound,
  },
  dune: {
    home: DuneHomeSkeleton,
    listing: DuneListingSkeleton,
    product: DuneProductSkeleton,
    page: DunePageSkeleton,
    categories: DuneCategoriesSkeleton,
    grid: DuneGridPageSkeleton,
    "not-found": DuneNotFound,
  },
  maximize: {
    home: MaxHomeSkeleton,
    listing: MaxListingSkeleton,
    product: MaxProductSkeleton,
    page: MaxPageSkeleton,
    categories: MaxCategoriesSkeleton,
    grid: MaxGridPageSkeleton,
    "not-found": MaxNotFound,
  },
  cello: {
    home: CelloHomeSkeleton,
    listing: CelloListingSkeleton,
    product: CelloProductSkeleton,
    page: CelloPageSkeleton,
    categories: CelloCategoriesSkeleton,
    grid: CelloGridPageSkeleton,
    "not-found": CelloNotFound,
  },
  medical: {
    home: MedicalHomeSkeleton,
    listing: MedicalListingSkeleton,
    product: MedicalProductSkeleton,
    page: MedicalPageSkeleton,
    categories: MedicalCategoriesSkeleton,
    grid: MedicalGridPageSkeleton,
    "not-found": MedicalNotFound,
  },
  gym: {
    home: GymHomeSkeleton,
    listing: GymListingSkeleton,
    product: GymProductSkeleton,
    page: GymPageSkeleton,
    categories: GymCategoriesSkeleton,
    grid: GymGridPageSkeleton,
    "not-found": GymNotFound,
  },
  market: {
    home: MarketHomeSkeleton,
    listing: MarketListingSkeleton,
    product: MarketProductSkeleton,
    page: MarketPageSkeleton,
    categories: MarketCategoriesSkeleton,
    grid: MarketGridPageSkeleton,
    "not-found": MarketNotFound,
  },
  stage: {
    home: StageHomeSkeleton,
    listing: StageListingSkeleton,
    product: StageProductSkeleton,
    page: StagePageSkeleton,
    categories: StageCategoriesSkeleton,
    grid: StageGridPageSkeleton,
    "not-found": StageNotFound,
  },
  qirat: {
    home: QiratHomeSkeleton,
    listing: QiratListingSkeleton,
    product: QiratProductSkeleton,
    page: QiratPageSkeleton,
    categories: QiratCategoriesSkeleton,
    grid: QiratGridPageSkeleton,
    "not-found": QiratNotFound,
  },
  arena: {
    home: ArenaHomeSkeleton,
    listing: ArenaListingSkeleton,
    product: ArenaProductSkeleton,
    page: ArenaPageSkeleton,
    categories: ArenaCategoriesSkeleton,
    // The category page (kind "grid") is Arena's game page.
    grid: ArenaGameSkeleton,
    "not-found": ArenaNotFound,
  },
  bunn: {
    home: BunnHomeSkeleton,
    listing: BunnListingSkeleton,
    product: BunnProductSkeleton,
    page: BunnPageSkeleton,
    categories: BunnCategoriesSkeleton,
    grid: BunnGridPageSkeleton,
    "not-found": BunnNotFound,
  },
  marsam: {
    home: MarsamHomeSkeleton,
    listing: MarsamListingSkeleton,
    product: MarsamProductSkeleton,
    page: MarsamPageSkeleton,
    categories: MarsamCategoriesSkeleton,
    grid: MarsamGridPageSkeleton,
    "not-found": MarsamNotFound,
  },
  hendam: {
    home: HendamHomeSkeleton,
    listing: HendamListingSkeleton,
    product: HendamProductSkeleton,
    page: HendamPageSkeleton,
    categories: HendamCategoriesSkeleton,
    grid: HendamGridPageSkeleton,
    "not-found": HendamNotFound,
  },
  farha: {
    home: FarhaHomeSkeleton,
    listing: FarhaListingSkeleton,
    product: FarhaProductSkeleton,
    page: FarhaPageSkeleton,
    categories: FarhaCategoriesSkeleton,
    grid: FarhaGridPageSkeleton,
    "not-found": FarhaNotFound,
  },
  nesma: {
    home: NesmaHomeSkeleton,
    listing: NesmaListingSkeleton,
    product: NesmaProductSkeleton,
    page: NesmaPageSkeleton,
    categories: NesmaCategoriesSkeleton,
    grid: NesmaGridPageSkeleton,
    "not-found": NesmaNotFound,
  },
  mawj: {
    home: MawjHomeSkeleton,
    listing: MawjListingSkeleton,
    product: MawjProductSkeleton,
    page: MawjPageSkeleton,
    categories: MawjCategoriesSkeleton,
    grid: MawjGridPageSkeleton,
    "not-found": MawjNotFound,
  },
  beit: {
    home: BeitHomeSkeleton,
    listing: BeitListingSkeleton,
    product: BeitProductSkeleton,
    page: BeitPageSkeleton,
    categories: BeitCategoriesSkeleton,
    grid: BeitGridPageSkeleton,
    "not-found": BeitNotFound,
  },
  waraq: {
    home: WaraqHomeSkeleton,
    listing: WaraqListingSkeleton,
    product: WaraqProductSkeleton,
    page: WaraqPageSkeleton,
    categories: WaraqCategoriesSkeleton,
    grid: WaraqGridPageSkeleton,
    "not-found": WaraqNotFound,
  },
  clothes: {
    home: ClothesHomeSkeleton,
    listing: ClothesListingSkeleton,
    product: ClothesProductSkeleton,
    page: ClothesPageSkeleton,
    categories: ClothesCategoriesSkeleton,
    grid: ClothesGridPageSkeleton,
    "not-found": ClothesNotFound,
  },
  warsha: {
    home: WarshaHomeSkeleton,
    listing: WarshaListingSkeleton,
    product: WarshaProductSkeleton,
    page: WarshaPageSkeleton,
    categories: WarshaCategoriesSkeleton,
    grid: WarshaGridPageSkeleton,
    "not-found": WarshaNotFound,
  },
};

export default function ThemeState({ kind }: { kind: StateKind }) {
  const id = useOptionalStoreTheme()?.id;
  const Comp = STATES[isThemePresetId(id) ? id : "default"][kind];
  return <Comp />;
}
