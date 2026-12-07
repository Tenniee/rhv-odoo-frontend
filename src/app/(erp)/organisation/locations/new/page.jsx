// frontend/src/app/(erp)/organisation/locations/new/page.jsx
"use client";

import NewRecord from "@/components/organisation/NewRecord";
import { LOCATION_FIELDS } from "@/config/organisation";
import { codeFromName } from "@/lib/admin";

export default function NewLocationPage() {
  return (
    <NewRecord
      path="/locations"
      fields={LOCATION_FIELDS}
      title="Add a location"
      intro="Type the name. The system makes a short code for it."
      backHref="/organisation/locations"
      detailHref={(id) => `/organisation/locations/${id}`}
      submitLabel="Save location"
      transform={(p) => ({ name: p.name, code: codeFromName(p.name).toUpperCase(), ...(p.owner_department_id ? { owner_department_id: p.owner_department_id } : {}) })}
    />
  );
}