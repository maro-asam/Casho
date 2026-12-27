"use client";

// Theme-wide UI events: any card can open the quick view, the search or the
// wishlist without prop-drilling. Their hosts are mounted once by the header.

export const QUICK_VIEW_EVENT = "warsha:quick-view";

export function openQuickView(productSlug: string) {
  window.dispatchEvent(new CustomEvent(QUICK_VIEW_EVENT, { detail: productSlug }));
}

export const SEARCH_EVENT = "warsha:search";

export function openSearch() {
  window.dispatchEvent(new Event(SEARCH_EVENT));
}

export const WISHLIST_EVENT = "warsha:wishlist";

export function openWishlist() {
  window.dispatchEvent(new Event(WISHLIST_EVENT));
}

export const recentKey = (storeSlug: string) => `warsha:recent:${storeSlug}`;
export const wishKey = (storeSlug: string) => `warsha:wish:${storeSlug}`;
export const searchesKey = (storeSlug: string) => `warsha:searches:${storeSlug}`;

export const FINDER_EVENT = "warsha:finder";

export function openFinder() {
  window.dispatchEvent(new Event(FINDER_EVENT));
}

/** The shopper's saved models, newest first (the first one is in use). */
export const ridesKey = (storeSlug: string) => `warsha:rides:${storeSlug}`;
