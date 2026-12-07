// frontend/src/components/admin/PermissionEditor.jsx
"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { permissionGroups } from "@/lib/admin";
import { useGet } from "@/lib/useGet";
import ConfirmBox from "@/components/admin/ConfirmBox";
import Alert from "@/components/ui/Alert";

// Choose what a role is allowed to do. Grouped by area. Changes are checked
// and confirmed before they are saved.
export default function PermissionEditor({ roleId, roleName, current, onSaved }) {
  const cat = useGet("/permissions");
  const groups = permissionGroups(cat.data);
  const [picked, setPicked] = useState(null);
  const now = new Set(current.map(String));
  const codeOf = Object.fromEntries(groups.flatMap((g) => g.items.map((p) => [String(p.id), p.code])));
  const chosen = picked ?? now;
  const added = [...chosen].filter((p) => !now.has(p));
  const removed = [...now].filter((p) => !chosen.has(p));

  const toggle = (id) => {
    const next = new Set(chosen);
    next.has(id) ? next.delete(id) : next.add(id);
    setPicked(next);
  };
  const toggleGroup = (g) => {
    const all = g.items.every((p) => chosen.has(String(p.id)));
    const next = new Set(chosen);
    g.items.forEach((p) => (all ? next.delete(String(p.id)) : next.add(String(p.id))));
    setPicked(next);
  };

  return (
    <section className="card">
      <h2 className="card-title">What this role can do</h2>
      <p className="card-text">Tick what people with the role “{roleName}” are allowed to do.</p>
      <Alert kind="error">{cat.error}</Alert>
      {cat.loading && !cat.data && <p className="card-text">Loading…</p>}
      {groups.map((g) => {
        const on = g.items.filter((p) => chosen.has(String(p.id))).length;
        return (
          <fieldset key={g.key} className="check-group">
            <legend>
              {g.title} <span className="muted">({on} of {g.items.length})</span>
            </legend>
            <button type="button" className="btn btn-secondary" onClick={() => toggleGroup(g)}>
              {on === g.items.length ? "Untick all" : "Tick all"}
            </button>
            <div className="check-list">
              {g.items.map((p) => (
                <label key={p.id} className="check-row">
                  <input type="checkbox" checked={chosen.has(String(p.id))} onChange={() => toggle(String(p.id))} />
                  <span>
                    <strong>{p.text || p.code}</strong>
                    {p.text && <span className="result-type">{p.code}</span>}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}

      {added.length + removed.length > 0 && (
        <ConfirmBox
          key={[...added, ...removed].join()}
          button="Save these changes"
          variant="primary"
          explain={`This changes what everyone with the role “${roleName}” can do, straight away.`}
          details={[
            ...(added.length ? [[`Will be allowed (${added.length})`, added.map((i) => codeOf[i] || i).join(", ")]] : []),
            ...(removed.length ? [[`Will no longer be allowed (${removed.length})`, removed.map((i) => codeOf[i] || i).join(", ")]] : []),
          ]}
          confirm="Yes, change the role"
          onConfirm={async () => {
            await apiFetch(`/roles/${roleId}/permissions`, { method: "PUT", body: { permission_ids: [...chosen] } });
            setPicked(null);
            return "The role has been changed.";
          }}
          onDone={onSaved}
        />
      )}
    </section>
  );
}