// frontend/src/app/(erp)/catalogue/units/page.jsx
"use client";

import SimpleList from "@/components/catalogue/SimpleList";
import { UNIT_FIELDS } from "@/config/catalogue";

export default function UnitsPage() {
  return (
    <SimpleList
      title="Units"
      intro="The ways items are counted, such as box, bottle or pair."
      endpoint="/units"
      fields={UNIT_FIELDS}
      addTitle="Add a unit"
      line={(u) => [u.code, u.dimension].filter(Boolean).join(" · ")}
    />
  );
}