import "./warsha.css";

import type { StorefrontTheme } from "../types";
import WarshaCart from "./cart/WarshaCart";
import WarshaCheckout from "./cart/WarshaCheckout";
import { WarshaCategoriesIndex, WarshaCategory } from "./categories/WarshaCategories";
import { warshaArabic, warshaLatin } from "./fonts";
import WarshaFooter from "./footer/WarshaFooter";
import WarshaHeader from "./header/WarshaHeader";
import WarshaHome from "./home/WarshaHome";
import { WarshaAbout, WarshaContact, WarshaTrack, WarshaPolicy } from "./info/WarshaInfo";
import WarshaListing from "./listing/WarshaListing";
import WarshaProduct from "./pdp/WarshaProduct";
import { WarshaStoreClosed } from "./states";

export const warshaTheme: StorefrontTheme = {
  usesFitment: true,
  rootClassName: `theme-warsha ${warshaArabic.variable} ${warshaLatin.variable}`,
  Header: WarshaHeader,
  Footer: WarshaFooter,
  Home: WarshaHome,
  ProductListing: WarshaListing,
  CategoriesIndex: WarshaCategoriesIndex,
  Category: WarshaCategory,
  Product: WarshaProduct,
  Cart: WarshaCart,
  Checkout: WarshaCheckout,
  About: WarshaAbout,
  Contact: WarshaContact,
  Track: WarshaTrack,
  Policy: WarshaPolicy,
  StoreClosed: WarshaStoreClosed,
};
