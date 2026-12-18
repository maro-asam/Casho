import "./beit.css";

import type { StorefrontTheme } from "../types";
import BeitCart from "./cart/BeitCart";
import BeitCheckout from "./cart/BeitCheckout";
import { BeitCategoriesIndex, BeitCategory } from "./categories/BeitCategories";
import { beitDisplay } from "./fonts";
import BeitFooter from "./footer/BeitFooter";
import BeitHeader from "./header/BeitHeader";
import BeitHome from "./home/BeitHome";
import { BeitAbout, BeitContact, BeitTrack, BeitPolicy } from "./info/BeitInfo";
import BeitListing from "./listing/BeitListing";
import BeitProduct from "./pdp/BeitProduct";
import { BeitStoreClosed } from "./states";

export const beitTheme: StorefrontTheme = {
  rootClassName: `theme-beit ${beitDisplay.variable}`,
  Header: BeitHeader,
  Footer: BeitFooter,
  Home: BeitHome,
  ProductListing: BeitListing,
  CategoriesIndex: BeitCategoriesIndex,
  Category: BeitCategory,
  Product: BeitProduct,
  Cart: BeitCart,
  Checkout: BeitCheckout,
  About: BeitAbout,
  Contact: BeitContact,
  Track: BeitTrack,
  Policy: BeitPolicy,
  StoreClosed: BeitStoreClosed,
};
