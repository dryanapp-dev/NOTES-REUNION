"use client";
import { useState } from "react";
import { BrandMark } from "../ui";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setBusy(false);
    if (res.ok) window.location.href = "/";
    else setError((await res.json().catch(() => ({}))).error || "Connexion impossible");
  }

  return (
    <main className="gate">
      <form onSubmit={submit}>
        <BrandMark />
        <h1>Notes de réunion</h1>
        <p>Entre ton mot de passe pour accéder à tes transcriptions.</p>
        <div className="field">
          <label htmlFor="pw">Mot de passe</label>
          <input id="pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy || !password}>{busy ? "Connexion…" : "Se connecter"}</button>
      </form>
    </main>
  );
}
