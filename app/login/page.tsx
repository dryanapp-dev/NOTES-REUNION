"use client";
import { useState } from "react";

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
    else setError((await res.json().catch(() => ({}))).error || "Erreur");
  }

  return (
    <main style={{ maxWidth: 380, paddingTop: 80 }}>
      <form className="card" onSubmit={submit}>
        <h1>Notes de réunion</h1>
        <label htmlFor="pw">Mot de passe</label>
        <input id="pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
        {error && <p className="error">{error}</p>}
        <div className="actions">
          <button disabled={busy || !password}>{busy ? "Connexion…" : "Se connecter"}</button>
        </div>
      </form>
    </main>
  );
}
