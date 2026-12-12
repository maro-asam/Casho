"use client";

import { CreateProductAction } from "@/actions/products/products.actions";
import { ProductForm, type BundleCandidate, type ProductCategory, type ProductFormLocks } from "./product-form/product-form";

export default function CreateProductForm({
  categories,
  products = [],
  locks,
  showProfit,
}: {
  categories: ProductCategory[];
  products?: BundleCandidate[];
  locks?: ProductFormLocks;
  showProfit?: boolean;
}) {
  return <ProductForm action={CreateProductAction} categories={categories} products={products} locks={locks} showProfit={showProfit} />;
}
