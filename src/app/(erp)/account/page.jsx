// frontend/src/app/(erp)/account/page.jsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth, displayName } from "@/lib/AuthProvider";
import Button from "@/components/ui/Button";
import TextField from "@/components/ui/TextField";
import Alert from "@/components/ui/Alert";

export default function AccountPage() {
  const { user, roles, changePassword, signOut } = useAuth();
  const router = useRouter();

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [signingOut, setSigningOut] = useState(false);

  async function handleChangePassword(event) {
    event.preventDefault();
    if (saving) return;
    setDone("");

    if (!current || !next || !confirm) {
      setError("Please fill in all three boxes.");
      return;
    }
    if (next !== confirm) {
      setError("The new password and the repeated password do not match. Please type them again.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      await changePassword(current, next);
      setDone("Password changed. Please use your new password the next time you sign in.");
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (err) {
      // Boxes keep what was typed so nothing has to be retyped.
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    await signOut();
    router.replace("/login");
  }

  const roleNames = (roles || []).map((r) => (typeof r === "string" ? r : r?.name)).filter(Boolean);

  return (
    <main className="page">
      <h1 className="page-title">My account</h1>

      <section className="card">
        <h2 className="card-title">{displayName(user) || "Your details"}</h2>
        {roleNames.length > 0 && (
          <div>
            <p className="card-text" style={{ marginBottom: "0.5rem" }}>Your role:</p>
            <div className="chips">
              {roleNames.map((r) => (
                <span key={r} className="chip">{r}</span>
              ))}
            </div>
          </div>
        )}
      </section>

      <form className="card" onSubmit={handleChangePassword} noValidate>
        <h2 className="card-title">Change my password</h2>
        <p className="card-text">
          Type your current password, then choose a new one and type it again to be sure.
        </p>

        <TextField
          label="Current password"
          type="password"
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
        />
        <TextField
          label="New password"
          type="password"
          autoComplete="new-password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
        />
        <TextField
          label="Type the new password again"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />

        <Alert kind="error">{error}</Alert>
        <Alert kind="success">{done}</Alert>

        <Button type="submit" loading={saving} loadingText="Saving…">
          Save new password
        </Button>
      </form>

      <section className="card">
        <h2 className="card-title">Finished for now?</h2>
        <p className="card-text">Signing out keeps your account safe on shared computers.</p>
        <Button variant="secondary" onClick={handleSignOut} loading={signingOut} loadingText="Signing you out…">
          Sign out
        </Button>
      </section>
    </main>
  );
}