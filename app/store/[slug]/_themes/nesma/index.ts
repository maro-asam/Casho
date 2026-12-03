import "./nesma.css";

import type { StorefrontTheme } from "../types";
import NesmaCart from "./cart/NesmaCart";
import NesmaCheckout from "./cart/NesmaCheckout";
import { NesmaCategoriesIndex, NesmaCategory } from "./categories/NesmaCategories";
import { nesmaDisplay } from "./fonts";
import NesmaFooter from "./footer/NesmaFooter";
import NesmaHeader from "./header/NesmaHeader";
import NesmaHome from "./home/NesmaHome";
import { NesmaAbout, NesmaContact, NesmaTrack, NesmaPolicy } from "./info/NesmaInfo";
import NesmaListing from "./listing/NesmaListing";
import NesmaProduct from "./pdp/NesmaProduct";
import { NesmaStoreClosed } from "./states";

export const nesmaTheme: StorefrontTheme = {
  rootClassName: `theme-nesma ${nesmaDisplay.variable}`,
  Header: NesmaHeader,
  Footer: NesmaFooter,
  Home: NesmaHome,
  ProductListing: NesmaListing,
  CategoriesIndex: NesmaCategoriesIndex,
  Category: NesmaCategory,
  Product: NesmaProduct,
  Cart: NesmaCart,
  Checkout: NesmaCheckout,
  About: NesmaAbout,
  Contact: NesmaContact,
  Track: NesmaTrack,
  Policy: NesmaPolicy,
  StoreClosed: NesmaStoreClosed,
};
