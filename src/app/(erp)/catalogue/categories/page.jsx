// frontend/src/app/(erp)/catalogue/categories/page.jsx
"use client";

import SimpleList from "@/components/catalogue/SimpleList";
import { CATEGORY_FIELDS } from "@/config/catalogue";

export default function CategoriesPage() {
  return (
    <SimpleList
      title="Categories"
      intro="Groups that help staff find items, such as Medicines or Cleaning supplies."
      endpoint="/product-categories"
      fields={CATEGORY_FIELDS}
      addTitle="Add a category"
      canEdit
      line={(c, all) => [all.find((x) => x.id === c.parent_id) ? `Inside ${all.find((x) => x.id === c.parent_id).name}` : "", c.is_active === false ? "Switched off" : ""].filter(Boolean).join(" · ")}
    />
  );
}