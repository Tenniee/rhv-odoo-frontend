// frontend/src/components/admin/UserDetail.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { delegationOf, roleOf, sessionOf, userOf, when } from "@/lib/admin";
import { itemsOf } from "@/lib/org";
import { useAuth } from "@/lib/AuthProvider";
import { useGet } from "@/lib/useGet";
import { useOptions } from "@/lib/useOptions";
import ConfirmBox from "@/components/admin/ConfirmBox";
import EmployeePicker from "@/components/organisation/EmployeePicker";
import RecordForm from "@/components/organisation/RecordForm";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import SelectField from "@/components/ui/SelectField";
import TextArea from "@/components/ui/TextArea";
import TextField from "@/components/ui/TextField";

const TABS = [
  ["account", "Account"],
  ["roles", "Roles"],
  ["sessions", "Sessions"],
  ["delegations", "Delegations"],
];

const ACCOUNT_FIELDS = [
  { key: "username", label: "Sign-in name", required: true },
  { key: "email", label: "Email address", type: "email" },
];

export default function UserDetail({ id }) {
  const base = `/users/${id}`;
  const { data, loading, error, reload } = useGet(base);
  const [tab, setTab] = useState("account");
  const [message, setMessage] = useState("");

  const u = data ? userOf(data) : null;
  const done = (m) => {
    setMessage(m || "Done.");
    return reload();
  };

  return (
    <main className="page page-wide">
      <Link href="/admin/users" className="back-link">
        <span aria-hidden="true">←</span> All users
      </Link>
      {loading && !data && <div className="skeleton" aria-hidden="true" />}
      {error && (
        <div className="card">
          <Alert kind="error">{error}</Alert>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </div>
      )}

      {u && (
        <>
          <header className="home-hello">
            <h1 className="page-title">{u.name}</h1>
            <p>
              <span className={`status status-${u.active ? "blue" : "red"}`}>{u.active ? "Active. Can sign in" : "Switched off. Cannot sign in"}</span>
            </p>
          </header>

          <div className="tabs tabs-4" role="tablist" aria-label="User sections">
            {TABS.map(([k, label]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={tab === k}
                className={`tab ${tab === k ? "tab-on" : ""}`}
                onClick={() => {
                  setTab(k);
                  setMessage("");
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <Alert kind="success">{message}</Alert>

          {tab === "account" && <AccountTab id={id} u={u} base={base} done={done} />}
          {tab === "roles" && <RolesTab u={u} base={base} done={done} />}
          {tab === "sessions" && <SessionsTab u={u} base={base} done={done} />}
          {tab === "delegations" && <DelegationsTab id={id} u={u} done={done} />}
        </>
      )}
    </main>
  );
}

function AccountTab({ u, base, done }) {
  const [editing, setEditing] = useState(false);

  return (
    <>
      <section className="card">
        <h2 className="card-title">Account details</h2>
        {editing ? (
          <RecordForm
            fields={ACCOUNT_FIELDS}
            initial={{ username: u.username, email: u.email }}
            mode="edit"
            submitLabel="Save changes"
            savingLabel="Saving…"
            onSubmit={async (payload) => {
              await apiFetch(base, { method: "PATCH", body: payload });
              setEditing(false);
              await done("Your changes have been saved.");
            }}
            onCancel={() => setEditing(false)}
          />
        ) : (
          <>
            <dl className="detail-list">
              <div>
                <dt>Sign-in name</dt>
                <dd>{u.username || "–"}</dd>
              </div>
              <div>
                <dt>Name (from the staff list)</dt>
                <dd>{u.fullName || "Not linked to a staff member"}</dd>
              </div>
              {u.department && (
                <div>
                  <dt>Department</dt>
                  <dd>{u.department}</dd>
                </div>
              )}
              <div>
                <dt>Email address</dt>
                <dd>{u.email || "–"}</dd>
              </div>
            </dl>
            <div>
              <Button variant="secondary" onClick={() => setEditing(true)}>
                Edit details
              </Button>
            </div>
          </>
        )}
      </section>

      <LinkStaff u={u} base={base} done={done} />

      <section className="card">
        <h2 className="card-title">Password</h2>
        <p className="card-text">Set a new password for this person. They should change it the next time they sign in.</p>
        <ConfirmBox
          button="Set a new password"
          explain={`You are about to replace the password for ${u.name}. Their old password will stop working.`}
          details={[["Person", u.name]]}
          field={{ label: "New password (needed)", type: "password", required: true }}
          confirm="Yes, set the password"
          onConfirm={async (pw) => {
            await apiFetch(`${base}/reset-password`, { method: "POST", body: { new_password: pw } });
            return "The password has been changed.";
          }}
          onDone={done}
        />
      </section>

      <section className="card">
        <h2 className="card-title">{u.active ? "Switch this account off" : "Switch this account back on"}</h2>
        <p className="card-text">
          {u.active
            ? "This person will not be able to sign in any more. Anyone signed in on a phone or computer right now will be signed out straight away."
            : "This person will be able to sign in again."}
        </p>
        <ConfirmBox
          button={u.active ? "Switch off this account" : "Switch on this account"}
          variant={u.active ? "secondary" : "primary"}
          explain={
            u.active
              ? `${u.name} will be signed out everywhere and will not be able to sign in until you switch the account back on.`
              : `${u.name} will be able to sign in again.`
          }
          details={[["Person", u.name]]}
          confirm={u.active ? "Yes, switch it off" : "Yes, switch it on"}
          onConfirm={async () => {
            await apiFetch(base, { method: "PATCH", body: { is_active: !u.active } });
            return u.active ? "The account is switched off and active sessions have ended." : "The account is switched on.";
          }}
          onDone={done}
        />
      </section>
    </>
  );
}

// Link this sign-in account to a person on the staff list.
function LinkStaff({ u, base, done }) {
  const [changing, setChanging] = useState(false);
  const [person, setPerson] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(employee_id, text) {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      await apiFetch(base, { method: "PATCH", body: { employee_id } });
      setChanging(false);
      setPerson(null);
      await done(text);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card">
      <h2 className="card-title">Staff member</h2>
      <p className="card-text">
        {u.employeeId
          ? `This account belongs to ${u.fullName || "a staff member"}${u.department ? ` (${u.department})` : ""}.`
          : "This account is not linked to anyone on the staff list yet."}
      </p>
      {!changing ? (
        <div>
          <Button variant="secondary" onClick={() => setChanging(true)}>
            {u.employeeId ? "Link to someone else" : "Link to a staff member"}
          </Button>
        </div>
      ) : (
        <div className="review-box-inline">
          <EmployeePicker label="Type the staff member’s name" value={person} onChange={setPerson} />
          <Alert kind="error">{error}</Alert>
          <div className="decision-buttons">
            <Button
              onClick={() => save(person.id, `This account is now linked to ${person.first_name || ""} ${person.last_name || ""}.`.replace(/\s+/g, " "))}
              loading={saving}
              loadingText="Saving…"
              disabled={!person}
            >
              Save link
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setChanging(false);
                setPerson(null);
                setError("");
              }}
              disabled={saving}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

function RolesTab({ u, base, done }) {
  const all = useGet("/roles");
  const roles = itemsOf(all.data || []).map(roleOf).filter((r) => r.active || u.roles.some((x) => String(x.id) === String(r.id)));
  const [picked, setPicked] = useState(null); // null = untouched
  const [saving, setSaving] = useState(false);
  const current = new Set(u.roles.map((r) => String(r.id)));
  const chosen = picked ?? current;
  const added = roles.filter((r) => chosen.has(String(r.id)) && !current.has(String(r.id)));
  const removed = roles.filter((r) => !chosen.has(String(r.id)) && current.has(String(r.id)));
  const changed = added.length + removed.length > 0;

  const toggle = (id) => {
    const next = new Set(chosen);
    next.has(String(id)) ? next.delete(String(id)) : next.add(String(id));
    setPicked(next);
  };

  return (
    <section className="card">
      <h2 className="card-title">Roles</h2>
      <p className="card-text">A role decides what a person can see and do. Tick the roles this person should have.</p>
      <Alert kind="error">{all.error}</Alert>
      {all.loading && !all.data && <p className="card-text">Loading…</p>}
      <div className="check-list">
        {roles.map((r) => (
          <label key={r.id} className="check-row">
            <input type="checkbox" checked={chosen.has(String(r.id))} onChange={() => toggle(r.id)} disabled={saving} />
            <span>
              <strong>{r.name}</strong>
              {r.description && <span className="result-type">{r.description}</span>}
              {u.roles.some((x) => String(x.id) === String(r.id) && (x.departmentId || x.locationId)) && (
                <span className="result-type">Limited to one department or location. This stays as it is.</span>
              )}
            </span>
          </label>
        ))}
      </div>
      {changed && (
        <ConfirmBox
          key={[...chosen].join(",")}
          button="Save these roles"
          variant="primary"
          explain={`You are changing what ${u.name} can do in the system.`}
          details={[
            ...(added.length ? [["Will be given", added.map((r) => r.name).join(", ")]] : []),
            ...(removed.length ? [["Will be taken away", removed.map((r) => r.name).join(", ")]] : []),
          ]}
          confirm="Yes, change the roles"
          onConfirm={async () => {
            setSaving(true);
            try {
              // Roles they already had keep their department, location and end date.
              const assignments = [...chosen].map((rid) => {
                const old = u.roles.find((x) => String(x.id) === rid);
                return old
                  ? { role_id: rid, department_id: old.departmentId, location_id: old.locationId, valid_to: old.validTo }
                  : { role_id: rid };
              });
              await apiFetch(`${base}/roles`, { method: "PUT", body: { assignments } });
            } finally {
              setSaving(false);
            }
            setPicked(null);
            return "The roles have been saved.";
          }}
          onDone={done}
        />
      )}
    </section>
  );
}

function SessionsTab({ u, base, done }) {
  const { data, loading, error, reload } = useGet(`${base}/sessions`);
  const rows = itemsOf(data || []).map(sessionOf);
  const live = rows.filter((s) => s.active);
  const past = rows.filter((s) => !s.active);
  return (
    <section className="card">
      <h2 className="card-title">Where {u.name} is signed in</h2>
      <Alert kind="error">{error}</Alert>
      {loading && !data && <p className="card-text">Loading…</p>}
      {data && live.length === 0 && <p className="card-text">They are not signed in anywhere right now.</p>}
      <ul className="review-lines">
        {live.map((s) => (
          <li key={s.id}>
            <span className="result-label">Signed in</span>
            <span className="result-type">{[`Since ${when(s.startedAt)}`, s.expiresAt ? `Ends ${when(s.expiresAt)}` : ""].filter(Boolean).join(" · ")}</span>
          </li>
        ))}
      </ul>
      {live.length > 0 && (
        <ConfirmBox
          button="Sign them out everywhere"
          explain={`${u.name} will be signed out on every phone and computer. They can sign in again with their password.`}
          details={[["Signed in on", `${live.length} device${live.length === 1 ? "" : "s"}`]]}
          confirm="Yes, sign them out"
          onConfirm={async () => {
            await apiFetch(`${base}/sessions/revoke`, { method: "POST" });
            await reload();
            return "They have been signed out everywhere.";
          }}
          onDone={done}
        />
      )}
      {past.length > 0 && (
        <details className="more">
          <summary>Earlier sign-ins ({past.length})</summary>
          <ul className="review-lines">
            {past.map((s) => (
              <li key={s.id}>
                <span className="result-label">{when(s.startedAt)}</span>
                <span className="result-type">{s.endedAt ? `Signed out ${when(s.endedAt)}` : "Expired"}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

function DelegationsTab({ id, u, done }) {
  const { user: me } = useAuth();
  const mine = me?.id != null && String(me.id) === String(id);
  const { data, loading, error, reload } = useGet(`/users/${id}/delegations`);
  const users = useOptions("/users?limit=100");
  const perms = useGet("/permissions");
  const permissionRows = itemsOf(perms.data?.permissions ?? perms.data ?? []);
  const permOptions = permissionRows.map((p) => ({ id: p.id, label: p.description || p.code }));
  const selectedPermission = permissionRows.find((p) => String(p.id) === String(perm));
  const itemScopedApproval = selectedPermission?.code === "stock_requests.approve";
  const nameOfUser = (uid) => (String(uid) === String(id) ? u.name : users.options.find((o) => String(o.id) === String(uid))?.label || "Someone");
  const nameOfPerm = (pid) => permOptions.find((o) => String(o.id) === String(pid))?.label || "";
  const rows = itemsOf(data || []).map(delegationOf);
  const [adding, setAdding] = useState(false);
  const [to, setTo] = useState("");
  const [perm, setPerm] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [reason, setReason] = useState("");
  const [allProducts, setAllProducts] = useState(true);
  const [productIds, setProductIds] = useState([]);
  const [productQuery, setProductQuery] = useState("");
  const productsResult = useGet(itemScopedApproval ? `/delegations/stock-items?q=${encodeURIComponent(productQuery)}` : null);
  const products = itemsOf(productsResult.data?.items ?? productsResult.data ?? []);
  const [step, setStep] = useState("form");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  function check(e) {
    e.preventDefault();
    if (!to) return setFormError("Please choose who will act for you.");
    if (!perm) return setFormError("Please choose what they may do for you.");
    if (itemScopedApproval && !allProducts && productIds.length === 0) return setFormError("Choose at least one store item, or choose all items.");
    if (!start || !end) return setFormError("Please choose the first and last day.");
    if (end < start) return setFormError("The last day cannot be before the first day.");
    if (!reason.trim()) return setFormError("Please say why, for example: on annual leave.");
    setFormError("");
    setStep("review");
  }
  async function save() {
    if (saving) return;
    setSaving(true);
    setFormError("");
    try {
      await apiFetch("/delegations", {
        method: "POST",
        body: {
          delegate_user_id: to,
          permission_id: perm,
          valid_from: new Date(`${start}T00:00:00`).toISOString(),
          valid_to: new Date(`${end}T23:59:59`).toISOString(),
          reason: reason.trim(),
          all_products: itemScopedApproval ? allProducts : true,
          product_ids: itemScopedApproval && !allProducts ? productIds : [],
        },
      });
      setAdding(false);
      setStep("form");
      setTo("");
      setPerm("");
      setStart("");
      setEnd("");
      setReason("");
      setAllProducts(true);
      setProductIds([]);
      setProductQuery("");
      await reload();
      done("The delegation has been saved.");
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card">
      <h2 className="card-title">Acting for each other</h2>
      <p className="card-text">A delegation lets another person do one thing on someone's behalf for a short time, for example approving while they are on leave.</p>
      <Alert kind="error">{error}</Alert>
      {loading && !data && <p className="card-text">Loading…</p>}
      {data && rows.length === 0 && <p className="card-text">Nothing set up for {u.name}.</p>}
      <ul className="review-lines">
        {rows.map((d) => {
          const stockScope = permissionRows.find((p) => String(p.id) === String(d.permissionId))?.code === "stock_requests.approve";
          return <li key={d.id}>
            <span className="result-label">
              {String(d.fromId) === String(id) ? `${nameOfUser(d.toId)} acts for ${u.name}` : `${u.name} acts for ${nameOfUser(d.fromId)}`}
            </span>
            <span className="result-type">
              {[nameOfPerm(d.permissionId), stockScope
                ? (d.allProducts ? "All current and future stock items" : `Only: ${d.products.slice(0, 5).map((p) => p.name).join(", ")}${d.products.length > 5 ? ` +${d.products.length - 5} more` : ""}`)
                : "", `${when(d.start)} to ${when(d.end)}`, d.active ? "" : "Ended", d.reason].filter(Boolean).join(" · ")}
            </span>
            {d.active && (
              <ConfirmBox
                button="Stop this"
                explain="The person acting will no longer be able to do this on their behalf."
                details={[["Was running", `${when(d.start)} to ${when(d.end)}`]]}
                confirm="Yes, stop it"
                onConfirm={async () => {
                  await apiFetch(`/delegations/${d.id}/revoke`, { method: "POST" });
                  await reload();
                  return "The delegation has been stopped.";
                }}
                onDone={done}
              />
            )}
          </li>;
        })}
      </ul>

      {!mine ? (
        <p className="card-text">Delegations are made by the person giving the authority. To set one up, sign in as that person and open your own account.</p>
      ) : !adding ? (
        <div>
          <Button variant="secondary" onClick={() => setAdding(true)}>
            + Let someone act for me
          </Button>
        </div>
      ) : step === "form" ? (
        <form className="form-stack" onSubmit={check} noValidate>
          <SelectField label="Who will act for you?" options={users.options.filter((o) => String(o.id) !== String(id))} value={to} onChange={(e) => setTo(e.target.value)} />
          <SelectField label="What may they do for you?" options={permOptions} value={perm} onChange={(e) => setPerm(e.target.value)} />
          {itemScopedApproval && (
            <div className="form-stack">
              <h3 className="card-title">Which stock items may they approve?</h3>
              <label className="check-row"><input type="radio" name="delegation-products" checked={allProducts} onChange={() => setAllProducts(true)} />All current and future stock items</label>
              <label className="check-row"><input type="radio" name="delegation-products" checked={!allProducts} onChange={() => setAllProducts(false)} />Only selected stock items</label>
              {!allProducts && <>
                <TextField label="Find a stock item" placeholder="Type its name or item code" value={productQuery} onChange={(e) => setProductQuery(e.target.value)} />
                {productsResult.loading && <p className="card-text">Finding items…</p>}
                <div className="review-lines" style={{ maxHeight: 280, overflowY: "auto" }}>
                  {products.map((product) => <label className="check-row" key={product.id}>
                    <input type="checkbox" checked={productIds.includes(product.id)} onChange={(e) => setProductIds((old) => e.target.checked
                      ? [...new Set([...old, product.id])] : old.filter((id) => id !== product.id))} />
                    {product.sku ? `${product.sku} — ` : ""}{product.name}
                  </label>)}
                  {!productsResult.loading && products.length === 0 && <p className="card-text">No items match that search.</p>}
                </div>
                <p className="field-hint">Only these items are included. New items will not be included automatically.</p>
                <Alert kind="error">{productsResult.error}</Alert>
              </>}
            </div>
          )}
          <TextField label="First day" type="date" value={start} onChange={(e) => setStart(e.target.value)} />
          <TextField label="Last day" type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
          <TextArea label="Reason (needed)" value={reason} onChange={(e) => setReason(e.target.value)} />
          <Alert kind="error">{users.error || perms.error}</Alert>
          <Alert kind="error">{formError}</Alert>
          <div className="decision-buttons">
            <Button type="submit">Check</Button>
            <Button variant="secondary" onClick={() => setAdding(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className="review-box">
          <h3 className="card-title">Please check before you save</h3>
          <p className="card-text">
            <strong>{nameOfUser(to)}</strong> will be able to <strong>{nameOfPerm(perm)}</strong> for you from {when(start)} to {when(end)}.
            {itemScopedApproval && ` Scope: ${allProducts ? "all current and future stock items" : `${productIds.length} selected stock item(s)`}.`}
          </p>
          <Alert kind="error">{formError}</Alert>
          <div className="decision-buttons">
            <Button onClick={save} loading={saving} loadingText="Saving…">
              Yes, save it
            </Button>
            <Button variant="secondary" onClick={() => setStep("form")} disabled={saving}>
              Go back and change
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
