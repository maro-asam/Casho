// Every column an uploaded (or pasted) media URL can be saved in. Keep it in
// sync with the upload call sites. Read by the store-deletion cleanup
// (./cleanup.ts) and by scripts/media/migrate-cloudinary.mjs, which loads this
// file directly — so it stays plain data with no imports.

export type MediaSource = {
  table: string;
  /** Plain text columns (URLs, or text with URLs in it). */
  text?: string[];
  /** String[] columns. */
  arrays?: string[];
  /** Json columns. */
  json?: string[];
  /** Which rows a store owns. Absent = Casho's own content: never collected, only re-checked. */
  owner?: "store" | "sharksStory";
};

export const MEDIA_SOURCES: MediaSource[] = [
  { table: "StoreSettings", text: ["logo", "coverImage", "ogImage"], json: ["themeConfig", "draftThemeConfig", "conversionConfig"], owner: "store" },
  { table: "Category", text: ["image"], owner: "store" },
  { table: "Product", text: ["image", "digitalUrl", "description"], arrays: ["images"], json: ["attributes"], owner: "store" },
  { table: "ProductVariant", text: ["imageUrl"], owner: "store" },
  { table: "Banner", text: ["image", "mobileImage"], owner: "store" },
  { table: "StorePopup", json: ["config"], owner: "store" },
  { table: "TopupRequest", text: ["receiptImage"], owner: "store" },
  { table: "StoreExpense", text: ["receiptUrl"], owner: "store" },
  { table: "Order", text: ["paymentProofUrl"], owner: "store" }, // shoppers' transfer screenshots
  { table: "ProductReview", text: ["customerAvatar"], owner: "store" },
  // Goes with the store: story → application → store all cascade.
  { table: "SharksStory", text: ["coverImageUrl", "logoUrl", "videoUrl", "videoPosterUrl"], owner: "sharksStory" },
  { table: "BlogPost", text: ["coverImage", "content"], arrays: ["gallery"] },
  { table: "ShowcaseSite", text: ["imageUrl"] }, // outlives the store (storeId → null)
  { table: "LandingTestimonial", text: ["photoUrl"] },
];
