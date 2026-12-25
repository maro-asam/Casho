import "./clothes.css";

import type { StorefrontTheme } from "../types";
import ClothesCart from "./cart/ClothesCart";
import ClothesCheckout from "./cart/ClothesCheckout";
import { ClothesCategoriesIndex, ClothesCategory } from "./categories/ClothesCategories";
import { clothesArabic, clothesLatin } from "./fonts";
import ClothesFooter from "./footer/ClothesFooter";
import ClothesHeader from "./header/ClothesHeader";
import ClothesHome from "./home/ClothesHome";
import { ClothesAbout, ClothesContact, ClothesTrack, ClothesPolicy } from "./info/ClothesInfo";
import ClothesListing from "./listing/ClothesListing";
import ClothesProduct from "./pdp/ClothesProduct";
import { ClothesStoreClosed } from "./states";

export const clothesTheme: StorefrontTheme = {
  rootClassName: `theme-clothes ${clothesArabic.variable} ${clothesLatin.variable}`,
  Header: ClothesHeader,
  Footer: ClothesFooter,
  Home: ClothesHome,
  ProductListing: ClothesListing,
  CategoriesIndex: ClothesCategoriesIndex,
  Category: ClothesCategory,
  Product: ClothesProduct,
  Cart: ClothesCart,
  Checkout: ClothesCheckout,
  About: ClothesAbout,
  Contact: ClothesContact,
  Track: ClothesTrack,
  Policy: ClothesPolicy,
  StoreClosed: ClothesStoreClosed,
};
