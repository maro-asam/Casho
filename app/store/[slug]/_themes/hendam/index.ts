import "./hendam.css";

import type { StorefrontTheme } from "../types";
import HendamCart from "./cart/HendamCart";
import HendamCheckout from "./cart/HendamCheckout";
import { HendamCategoriesIndex, HendamCategory } from "./categories/HendamCategories";
import { hendamArabic, hendamLatin } from "./fonts";
import HendamFooter from "./footer/HendamFooter";
import HendamHeader from "./header/HendamHeader";
import HendamHome from "./home/HendamHome";
import { HendamAbout, HendamContact, HendamTrack, HendamPolicy } from "./info/HendamInfo";
import HendamListing from "./listing/HendamListing";
import HendamProduct from "./pdp/HendamProduct";
import { HendamStoreClosed } from "./states";

export const hendamTheme: StorefrontTheme = {
  rootClassName: `theme-hendam ${hendamArabic.variable} ${hendamLatin.variable}`,
  Header: HendamHeader,
  Footer: HendamFooter,
  Home: HendamHome,
  ProductListing: HendamListing,
  CategoriesIndex: HendamCategoriesIndex,
  Category: HendamCategory,
  Product: HendamProduct,
  Cart: HendamCart,
  Checkout: HendamCheckout,
  About: HendamAbout,
  Contact: HendamContact,
  Track: HendamTrack,
  Policy: HendamPolicy,
  StoreClosed: HendamStoreClosed,
};
