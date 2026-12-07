// frontend/src/app/(erp)/catalogue/items/new/page.jsx
"use client";

import NewRecord from "@/components/organisation/NewRecord";
import { PRODUCT_FIELDS } from "@/config/catalogue";
import { autoSku } from "@/lib/catalogue";

export default function NewItemPage() {
  return (
    <NewRecord
      path="/products"
      fields={PRODUCT_FIELDS}
      title="Add an item"
      intro="Fill in the boxes below. You can set reorder rules and supplier prices on the next page."
      backHref="/catalogue/items"
      detailHref={(id) => `/catalogue/items/${id}`}
      submitLabel="Save item"
      transform={(p) => ({ ...p, sku: p.sku || autoSku() })}
    />
  );
}