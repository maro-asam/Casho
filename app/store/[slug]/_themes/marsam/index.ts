import "./marsam.css";

import type { StorefrontTheme } from "../types";
import MarsamCart from "./cart/MarsamCart";
import MarsamCheckout from "./cart/MarsamCheckout";
import { MarsamCategoriesIndex, MarsamCategory } from "./categories/MarsamCategories";
import { marsamArabic, marsamLatin, marsamMono } from "./fonts";
import MarsamFooter from "./footer/MarsamFooter";
import MarsamHeader from "./header/MarsamHeader";
import MarsamHome from "./home/MarsamHome";
import { MarsamAbout, MarsamContact, MarsamPolicy, MarsamTrack } from "./info/MarsamInfo";
import MarsamListing from "./listing/MarsamListing";
import MarsamProduct from "./pdp/MarsamProduct";
import { MarsamStoreClosed } from "./states";

export const marsamTheme: StorefrontTheme = {
  rootClassName: `theme-marsam ${marsamArabic.variable} ${marsamLatin.variable} ${marsamMono.variable}`,
  Header: MarsamHeader,
  Footer: MarsamFooter,
  Home: MarsamHome,
  ProductListing: MarsamListing,
  CategoriesIndex: MarsamCategoriesIndex,
  Category: MarsamCategory,
  Product: MarsamProduct,
  Cart: MarsamCart,
  Checkout: MarsamCheckout,
  About: MarsamAbout,
  Contact: MarsamContact,
  Track: MarsamTrack,
  Policy: MarsamPolicy,
  StoreClosed: MarsamStoreClosed,
};
