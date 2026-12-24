import "./waraq.css";

import type { StorefrontTheme } from "../types";
import WaraqCart from "./cart/WaraqCart";
import WaraqCheckout from "./cart/WaraqCheckout";
import { WaraqCategoriesIndex, WaraqCategory } from "./categories/WaraqCategories";
import { waraqDisplay, waraqHand } from "./fonts";
import WaraqFooter from "./footer/WaraqFooter";
import WaraqHeader from "./header/WaraqHeader";
import WaraqHome from "./home/WaraqHome";
import { WaraqAbout, WaraqContact, WaraqTrack, WaraqPolicy } from "./info/WaraqInfo";
import WaraqListing from "./listing/WaraqListing";
import WaraqProduct from "./pdp/WaraqProduct";
import { WaraqStoreClosed } from "./states";

export const waraqTheme: StorefrontTheme = {
  rootClassName: `theme-waraq ${waraqDisplay.variable} ${waraqHand.variable}`,
  Header: WaraqHeader,
  Footer: WaraqFooter,
  Home: WaraqHome,
  ProductListing: WaraqListing,
  CategoriesIndex: WaraqCategoriesIndex,
  Category: WaraqCategory,
  Product: WaraqProduct,
  Cart: WaraqCart,
  Checkout: WaraqCheckout,
  About: WaraqAbout,
  Contact: WaraqContact,
  Track: WaraqTrack,
  Policy: WaraqPolicy,
  StoreClosed: WaraqStoreClosed,
};
