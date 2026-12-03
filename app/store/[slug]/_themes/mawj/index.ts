import "./mawj.css";

import type { StorefrontTheme } from "../types";
import MawjCart from "./cart/MawjCart";
import MawjCheckout from "./cart/MawjCheckout";
import { MawjCategoriesIndex, MawjCategory } from "./categories/MawjCategories";
import { mawjDisplay } from "./fonts";
import MawjFooter from "./footer/MawjFooter";
import MawjHeader from "./header/MawjHeader";
import MawjHome from "./home/MawjHome";
import { MawjAbout, MawjContact, MawjTrack, MawjPolicy } from "./info/MawjInfo";
import MawjListing from "./listing/MawjListing";
import MawjProduct from "./pdp/MawjProduct";
import { MawjStoreClosed } from "./states";

export const mawjTheme: StorefrontTheme = {
  rootClassName: `theme-mawj ${mawjDisplay.variable}`,
  Header: MawjHeader,
  Footer: MawjFooter,
  Home: MawjHome,
  ProductListing: MawjListing,
  CategoriesIndex: MawjCategoriesIndex,
  Category: MawjCategory,
  Product: MawjProduct,
  Cart: MawjCart,
  Checkout: MawjCheckout,
  About: MawjAbout,
  Contact: MawjContact,
  Track: MawjTrack,
  Policy: MawjPolicy,
  StoreClosed: MawjStoreClosed,
};
