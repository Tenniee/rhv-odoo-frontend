"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthProvider";
import { APP_NAME } from "@/config";
import Button from "@/components/ui/Button";
import TextField from "@/components/ui/TextField";
import Alert from "@/components/ui/Alert";

export default function LoginPage() {
  const { status, signIn } = useAuth();
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Already signed in? Go straight to Home.
  useEffect(() => {
    if (status === "signed-in") router.replace("/home");
  }, [status, router]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;

    if (!username.trim() || !password) {
      setError("Please type your username and your password.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      await signIn(username.trim(), password);
      router.replace("/home");
    } catch (err) {
      // Keep what the person typed so they only fix what is wrong.
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-hero" aria-hidden="true">
        <div className="hero-content">
          <div className="logo-mark">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3z" fill="#dc2626" />
            </svg>
          </div>
          <h2 className="hero-title">{APP_NAME}</h2>
          <p className="hero-text">Everything you need for your daily work, in one simple place.</p>
          <ul className="hero-points">
            <li><span className="dot">1</span> Type your username</li>
            <li><span className="dot">2</span> Type your password</li>
            <li><span className="dot">3</span> Press the red button</li>
          </ul>
        </div>
      </section>

      <section className="login-panel">
        <form className="login-card" onSubmit={handleSubmit} noValidate>
          <div>
            <h1 className="login-title">Welcome</h1>
            <p className="login-sub">Please sign in to continue.</p>
          </div>

          <div className="login-form">
            <TextField
              label="Username"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoFocus
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            <TextField
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <Alert kind="error">{error}</Alert>

            <Button
              type="submit"
              block
              arrow
              loading={saving}
              loadingText="Signing you in…"
            >
              Sign in
            </Button>
          </div>

          <p className="login-help">
            Forgot your password? Please ask your administrator to set a new one for you.
          </p>
        </form>
      </section>
    </main>
  );
}