// frontend/src/components/requests/RequestActions.jsx
"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { requestStatus } from "@/lib/requests";
import { stockActions } from "@/lib/stockRequests";
import { useAccess } from "@/lib/access";
import { useIdempotencyKey } from "@/lib/idempotency";
import { useOptions } from "@/lib/useOptions";
import BatchSelect from "@/components/inventory/BatchSelect";
import SelectField from "@/components/ui/SelectField";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import TextArea from "@/components/ui/TextArea";
import TextField from "@/components/ui/TextField";

// Plain words for each action. `note` is "none", "optional" or "required".
const ACTIONS = {
  submit: {
    button: "Send for approval",
    variant: "primary",
    explain: "This sends your request for approval. You will not be able to change it after it is sent. If you are allowed to approve for your department, it is approved straight away and goes to the Store.",
    confirm: "Yes, send it",
    saving: "Sending…",
    note: "none",
    done: "Your request has been sent for approval.",
  },
  approve: {
    button: "Approve",
    variant: "primary",
    explain: "You are saying YES to this request. Check how many of each item you are approving. You can lower a number, or type 0 to leave an item out.",
    confirm: "Yes, approve it",
    saving: "Approving…",
    note: "none",
    done: "You approved this request.",
  },
  reject: {
    button: "Reject",
    variant: "secondary",
    explain: "You are saying NO. The person who asked will be told.",
    confirm: "Yes, reject it",
    saving: "Rejecting…",
    note: "required",
    noteLabel: "Please tell us why you are rejecting it (needed)",
    done: "You rejected this request.",
  },
  cancel: {
    button: "Cancel this request",
    variant: "secondary",
    explain: "This request will be stopped. Nothing will be supplied.",
    confirm: "Yes, cancel it",
    saving: "Cancelling…",
    note: "optional",
    noteLabel: "Add a note (you can leave this empty)",
    done: "This request has been cancelled.",
  },
  close: {
    button: "Close this request",
    variant: "secondary",
    explain: "Use this when nothing more will be supplied. The request will be finished.",
    confirm: "Yes, close it",
    saving: "Closing…",
    note: "optional",
    noteLabel: "Add a note (you can leave this empty)",
    done: "This request has been closed.",
  },
  fulfil: {
    button: "Give out items",
    variant: "primary",
    explain: "Type how many of each item you are handing over now. These will be taken out of stock.",
    confirm: "Yes, give these out",
    saving: "Giving out…",
    note: "none",
    done: "The items have been given out and taken out of stock.",
  },
};

// The buttons for the next step, and the "check it first" screen for each.
export default function RequestActions({ request, id, reload, onDone }) {
  const stage = requestStatus(request.status, request.remainingCount).stage;
  const { can } = useAccess();
  // Deciding on a request is limited to people with approval rights for THAT request's department
  // (or a global role such as CEO/COO). Sending and cancelling stay open: the server allows the owner.
  const keys = stockActions(stage, request.status).filter((k) => {
    if (!["approve", "reject", "fulfil", "close"].includes(k)) return true;
    if (!can("stock_requests.approve", { departmentId: request.departmentId })) return false;
    if (k === "approve") return request.lines.some((line) => line.canApprove);
    if (k === "reject") return request.canReject;
    return true;
  });
  const keyFor = useIdempotencyKey();
  const stores = useOptions("/locations");

  const [choice, setChoice] = useState(null);
  const [note, setNote] = useState("");
  const [qtys, setQtys] = useState({});
  const [storeId, setStoreId] = useState("");
  const [batches, setBatches] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (keys.length === 0) return null;
  const cfg = choice ? ACTIONS[choice] : null;

  function pick(key) {
    setChoice(key);
    setNote("");
    setError("");
    setStoreId("");
    setBatches({});
    if (key === "fulfil") {
      setQtys(Object.fromEntries(request.lines.map((l, i) => [i, String(l.remaining)])));
    }
    if (key === "approve") {
      setQtys(Object.fromEntries(request.lines.map((l, i) => [i, String(l.canApprove ? (l.approved > 0 ? l.approved : l.requested) : 0)])));
    }
  }

  async function confirm() {
    if (saving) return;
    let body;
    if (cfg.note === "required" && !note.trim()) {
      setError("Please write a short reason before you continue.");
      return;
    }
    if (choice === "approve") {
      const pairs = request.lines.filter((l) => l.canApprove).map((l) => [l.id, Number(qtys[request.lines.indexOf(l)])]);
      if (pairs.some(([, q]) => Number.isNaN(q) || q < 0)) {
        setError("Please type a number (0 or more) for every item.");
        return;
      }
      const over = request.lines.find((l, i) => Number(qtys[i]) > l.requested);
      if (over) {
        setError(`“${over.name}”: only ${over.requested} was asked for. Please type ${over.requested} or fewer.`);
        return;
      }
      if (pairs.every(([, q]) => q === 0)) {
        setError("You have set every item to 0. If you do not want to approve this, please use Reject instead.");
        return;
      }
      body = { lines: pairs };
    } else if (choice === "fulfil") {
      if (!storeId) {
        setError("Please choose which store is giving the items out.");
        return;
      }
      const lines = request.lines
        .map((l, i) => ({ l, quantity: Number(qtys[i]) }))
        .filter((x) => x.quantity > 0);
      if (lines.length === 0) {
        setError("Please type how many to give out for at least one item.");
        return;
      }
      const over = lines.find((x) => x.quantity > x.l.remaining);
      if (over) {
        setError(`“${over.l.name}”: only ${over.l.remaining} is still needed. Please type ${over.l.remaining} or fewer.`);
        return;
      }
      body = {
        lines: lines.map(({ l, quantity }) => ({
          request_line_id: l.id,
          location_id: storeId,
          quantity,
          ...(batches[l.id] ? { batch_id: batches[l.id] } : {}),
        })),
      };
    } else if (cfg.note !== "none") {
      body = note.trim() ? { reason: note.trim() } : {};
    }

    setSaving(true);
    setError("");
    try {
      const headers = choice === "fulfil" ? { "Idempotency-Key": keyFor(JSON.stringify(body)) } : undefined;
      const result = await apiFetch(`/stock-requests/${id}/${choice}`, { method: "POST", body, headers });
      const now = result?.status ? ` It is now: ${requestStatus(result.status).label}.` : "";
      // A request from someone who may approve for their department is approved on the spot.
      const text =
        choice === "submit" && result?.auto_approved
          ? "Your request was sent and approved automatically. The Store has been told."
          : `${cfg.done}${now}`;
      onDone(text);
      setChoice(null);
      await reload();
    } catch (err) {
      // Keep what was typed so nothing has to be entered again.
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!cfg) {
    return (
      <section className="card" aria-labelledby="next-step">
        <h2 className="card-title" id="next-step">
          What would you like to do?
        </h2>
        <div className="decision-buttons">
          {keys.map((k) => (
            <Button key={k} variant={ACTIONS[k].variant} onClick={() => pick(k)}>
              {ACTIONS[k].button}
            </Button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="card review-box" aria-labelledby="check-first">
      <h2 className="card-title" id="check-first">
        Please check before you continue
      </h2>
      <p className="review-line">
        <strong>{cfg.button}:</strong> {request.number}
      </p>
      <p className="card-text">{cfg.explain}</p>

      {choice === "approve" &&
        request.lines.map((l, i) => (
          l.canApprove ? <TextField
              key={l.id ?? i}
              label={`${l.name}: how many to approve?`}
              hint={`Asked for: ${l.requested}${l.unit ? ` ${l.unit}` : ""}`}
              type="number"
              inputMode="decimal"
              min="0"
              value={qtys[i] ?? ""}
              onChange={(e) => setQtys((q) => ({ ...q, [i]: e.target.value }))}
              disabled={saving}
            /> : <p key={l.id ?? i} className="field-hint">{l.name} · outside this delegation’s item scope; another approver can review it.</p>
        ))}

      {choice === "fulfil" && (
        <>
          <SelectField
            label="Which store is giving the items out? (needed)"
            options={stores.options}
            value={storeId}
            onChange={(e) => setStoreId(e.target.value)}
            disabled={saving}
          />
          {request.lines.map((l, i) =>
            l.remaining > 0 ? (
              <div key={l.id ?? i} className="line-card">
                <TextField
                  label={`${l.name}: how many now?`}
                  hint={`Still needed: ${l.remaining}${l.unit ? ` ${l.unit}` : ""}`}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  value={qtys[i] ?? ""}
                  onChange={(e) => setQtys((q) => ({ ...q, [i]: e.target.value }))}
                  disabled={saving}
                />
                {l.productId && storeId && (
                  <BatchSelect
                    productId={l.productId}
                    locationId={storeId}
                    unit={l.unit}
                    value={batches[l.id] || ""}
                    onChange={(v) => setBatches((b) => ({ ...b, [l.id]: v }))}
                    disabled={saving}
                  />
                )}
              </div>
            ) : null
          )}
          <Alert kind="error">{stores.error}</Alert>
        </>
      )}

      {cfg.note !== "none" && (
        <TextArea label={cfg.noteLabel} value={note} onChange={(e) => setNote(e.target.value)} disabled={saving} />
      )}

      <Alert kind="error">{error}</Alert>

      <div className="decision-buttons">
        <Button onClick={confirm} loading={saving} loadingText={cfg.saving}>
          {cfg.confirm}
        </Button>
        <Button variant="secondary" onClick={() => setChoice(null)} disabled={saving}>
          Go back
        </Button>
      </div>
    </section>
  );
}
