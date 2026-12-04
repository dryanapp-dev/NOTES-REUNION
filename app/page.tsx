"use client";
import { useEffect, useState } from "react";
import { PLATFORM_LABEL } from "@/lib/meeting-url";

interface Item {
  key: string;
  platform: string;
  nativeId: string;
  title: string;
  createdAt: string;
  hasSummary: boolean;
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [passcode, setPasscode] = useState("");
  const [language, setLanguage] = useState("fr");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [items, setItems] = useState<Item[] | null>(null);
  const [listError, setListError] = useState("");

  useEffect(() => {
    fetch("/api/meetings")
      .then((r) => r.json())
      .then((d) => (d.error ? setListError(d.error) : setItems(d.meetings)))
      .catch(() => setListError("Impossible de charger l'historique"));
  }, []);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/bots", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, title, passcode, language }),
    });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(d.error || "Erreur");
    window.location.href = `/m/${d.platform}/${encodeURIComponent(d.nativeId)}`;
  }

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    window.location.href = "/login";
  }

  return (
    <main>
      <header className="top">
        <h1>Notes de réunion</h1>
        <button className="ghost" onClick={logout}>Déconnexion</button>
      </header>

      <form className="card" onSubmit={send}>
        <h2>Envoyer le bot dans une réunion</h2>
        <label htmlFor="url">Lien de la réunion (Google Meet, Zoom ou Teams)</label>
        <input id="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://meet.google.com/abc-defg-hij" required />
        <div className="row">
          <div>
            <label htmlFor="title">Titre (facultatif)</label>
            <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Revue mensuelle ZS" />
          </div>
          <div>
            <label htmlFor="lang">Langue parlée</label>
            <select id="lang" value={language} onChange={(e) => setLanguage(e.target.value)}>
              <option value="fr">Français</option>
              <option value="en">Anglais</option>
              <option value="auto">Détection automatique</option>
            </select>
          </div>
        </div>
        <label htmlFor="pc">Code secret (si non inclus dans le lien)</label>
        <input id="pc" value={passcode} onChange={(e) => setPasscode(e.target.value)} />
        <p className="muted">Google Meet : admets le bot depuis la salle d'attente quand il demande à entrer.</p>
        {error && <p className="error">{error}</p>}
        <div className="actions">
          <button disabled={busy || !url}>{busy ? "Envoi…" : "Envoyer le bot"}</button>
        </div>
      </form>

      <section className="card">
        <h2>Réunions</h2>
        {listError && <p className="error">{listError}</p>}
        {!items && !listError && <p className="muted">Chargement…</p>}
        {items && !items.length && <p className="muted">Aucune réunion pour l'instant.</p>}
        <div className="list">
          {items?.map((m) => (
            <a key={m.key} href={`/m/${m.platform}/${encodeURIComponent(m.nativeId)}`}>
              <span>
                <strong>{m.title}</strong>
                <br />
                <span className="muted">
                  {PLATFORM_LABEL[m.platform] || m.platform} · {new Date(m.createdAt).toLocaleString("fr-FR")}
                </span>
              </span>
              <span className={`badge ${m.hasSummary ? "ok" : ""}`}>{m.hasSummary ? "Compte rendu" : "Transcription"}</span>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}
