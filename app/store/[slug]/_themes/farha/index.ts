import "./farha.css";

import type { StorefrontTheme } from "../types";
import FarhaCart from "./cart/FarhaCart";
import FarhaCheckout from "./cart/FarhaCheckout";
import { FarhaCategoriesIndex, FarhaCategory } from "./categories/FarhaCategories";
import { farhaDisplay, farhaHand } from "./fonts";
import FarhaFooter from "./footer/FarhaFooter";
import FarhaHeader from "./header/FarhaHeader";
import FarhaHome from "./home/FarhaHome";
import { FarhaAbout, FarhaContact, FarhaTrack, FarhaPolicy } from "./info/FarhaInfo";
import FarhaListing from "./listing/FarhaListing";
import FarhaProduct from "./pdp/FarhaProduct";
import { FarhaStoreClosed } from "./states";

export const farhaTheme: StorefrontTheme = {
  rootClassName: `theme-farha ${farhaDisplay.variable} ${farhaHand.variable}`,
  Header: FarhaHeader,
  Footer: FarhaFooter,
  Home: FarhaHome,
  ProductListing: FarhaListing,
  CategoriesIndex: FarhaCategoriesIndex,
  Category: FarhaCategory,
  Product: FarhaProduct,
  Cart: FarhaCart,
  Checkout: FarhaCheckout,
  About: FarhaAbout,
  Contact: FarhaContact,
  Track: FarhaTrack,
  Policy: FarhaPolicy,
  StoreClosed: FarhaStoreClosed,
};
