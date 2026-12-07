// frontend/src/components/organisation/ActiveSwitch.jsx
"use client";

import { apiFetch } from "@/lib/api";
import ConfirmBox from "@/components/admin/ConfirmBox";

// Switch a record off (or back on). Nothing is deleted, it is only hidden
// from new work. Sends PATCH { is_active }.
export default function ActiveSwitch({ path, active, name, noun, onDone }) {
  const on = active !== false;
  return (
    <section className="card">
      <h2 className="card-title">{on ? `Switch this ${noun} off` : `Switch this ${noun} back on`}</h2>
      <p className="card-text">
        {on
          ? `Nothing is deleted. ${name} is simply marked as no longer in use.`
          : `${name} is switched off right now. Switch it on to use it again.`}
      </p>
      <ConfirmBox
        button={on ? "Switch off" : "Switch on"}
        variant={on ? "secondary" : "primary"}
        explain={on ? `${name} will be marked as no longer in use.` : `${name} will be in use again.`}
        details={[[noun[0].toUpperCase() + noun.slice(1), name]]}
        confirm={on ? "Yes, switch it off" : "Yes, switch it on"}
        onConfirm={async () => {
          await apiFetch(path, { method: "PATCH", body: { is_active: !on } });
          return on ? "Switched off." : "Switched on.";
        }}
        onDone={() => onDone?.()}
      />
    </section>
  );
}