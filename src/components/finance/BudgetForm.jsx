// frontend/src/components/finance/BudgetForm.jsx
"use client";

import { useRef, useState } from "react";
import { itemsOf } from "@/lib/org";
import { money } from "@/lib/format";
import { useGet } from "@/lib/useGet";
import { useOptions } from "@/lib/useOptions";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";
import TextField from "@/components/ui/TextField";

// A budget: a name, a department, an open period and an amount for each category.
// mode="create" sends { department_id, finance_period_id, name, lines }.
// mode="edit" (initial comes from financeOf) sends { name, lines }; the original amounts are kept.
export default function BudgetForm({ initial, mode = "create", submitLabel, savingLabel, onSubmit, onCancel }) {
  const edit = mode === "edit";
  const departments = useOptions(edit ? null : "/departments?limit=100");
  const periods = useGet(edit ? null : "/finance/periods");
  const openPeriods = itemsOf(periods.data || []).filter((p) => p.status === "open").map((p) => ({ id: p.id, label: p.name }));
  const next = useRef(1);

  const [name, setName] = useState(initial?.raw?.name || "");
  const [departmentId, setDepartmentId] = useState("");
  const [periodId, setPeriodId] = useState("");
  const [lines, setLines] = useState(() =>
    initial?.lines?.length
      ? initial.lines.map((l, i) => ({ key: i, category: l.name, original: l.original, revised: String(l.revised ?? ""), fixed: true }))
      : [{ key: 0, category: "", original: null, revised: "" }]
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const setLine = (key, patch) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const total = lines.reduce((t, l) => t + (Number(l.revised) || 0), 0);

  async function submit(e) {
    e.preventDefault();
    if (saving) return;
    if (!name.trim()) return setError("Please give the budget a name.");
    if (!edit && !departmentId) return setError("Please choose the department.");
    if (!edit && !periodId) return setError("Please choose the finance period.");
    const filled = lines.filter((l) => l.category.trim() || l.revised);
    if (filled.length === 0) return setError("Please add at least one category with an amount.");
    const bad = filled.find((l) => !l.category.trim() || !(Number(l.revised) >= 0) || l.revised === "");
    if (bad) return setError("Every category needs a name and an amount.");
    const names = filled.map((l) => l.category.trim().toLowerCase());
    if (new Set(names).size !== names.length) return setError("Each category can only appear once.");
    const body = {
      name: name.trim(),
      lines: filled.map((l) => ({
        category: l.category.trim(),
        original_amount: l.original ?? Number(l.revised),
        revised_amount: Number(l.revised),
      })),
    };
    if (!edit) {
      body.department_id = departmentId;
      body.finance_period_id = periodId;
    }
    setSaving(true);
    setError("");
    try {
      await onSubmit(body);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      <TextField label="Budget name (needed)" hint="For example: Pharmacy supplies" value={name} onChange={(e) => setName(e.target.value)} disabled={saving} />
      {!edit && (
        <>
          <SelectField label="Which department? (needed)" options={departments.options} value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} disabled={saving} />
          <SelectField
            label="Which finance period? (needed)"
            hint="Only open periods can be chosen."
            options={openPeriods}
            value={periodId}
            onChange={(e) => setPeriodId(e.target.value)}
            disabled={saving}
          />
        </>
      )}

      <h2 className="section-title">Amounts by category</h2>
      <div className="lines">
        {lines.map((l, i) => (
          <div key={l.key} className="line-card">
            <TextField label="Category" hint="For example: Drugs, Cleaning or Fuel." value={l.category} onChange={(e) => setLine(l.key, { category: e.target.value })} disabled={saving || l.fixed} />
            <TextField
              label={l.fixed ? "Amount now (₦)" : "Amount (₦)"}
              hint={l.fixed && l.original != null ? `Started at ${money(l.original)}` : undefined}
              type="number"
              inputMode="decimal"
              min="0"
              value={l.revised}
              onChange={(e) => setLine(l.key, { revised: e.target.value })}
              disabled={saving}
            />
            {!l.fixed && lines.length > 1 && (
              <Button variant="secondary" onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} disabled={saving}>
                Remove
              </Button>
            )}
          </div>
        ))}
        <div>
          <Button variant="secondary" onClick={() => setLines((ls) => [...ls, { key: 1000 + next.current++, category: "", original: null, revised: "" }])} disabled={saving}>
            + Add a category
          </Button>
        </div>
      </div>
      <p className="card-text">
        Total: <strong>{money(total)}</strong>
      </p>
      <Alert kind="error">{departments.error || periods.error}</Alert>
      <Alert kind="error">{error}</Alert>
      <div className="decision-buttons">
        <Button type="submit" loading={saving} loadingText={savingLabel || "Saving…"}>
          {submitLabel || "Save budget"}
        </Button>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}