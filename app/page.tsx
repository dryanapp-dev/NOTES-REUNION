"use client";
import { useEffect, useState } from "react";
import { parseMeetingUrl, PLATFORM_LABEL } from "@/lib/meeting-url";
import { TopBar, logout } from "./ui";

interface Item {
  key: string;
  platform: string;
  nativeId: string;
  title: string;
  createdAt: string;
}

function shortDate(iso: string) {
  const d = new Date(iso);
  return (
    d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) +
    ", " +
    d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
  );
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [passcode, setPasscode] = useState("");
  const [language, setLanguage] = useState("fr");
  const [showMore, setShowMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [items, setItems] = useState<Item[] | null>(null);
  const [listError, setListError] = useState("");

  const parsed = url.trim() ? parseMeetingUrl(url) : null;

  useEffect(() => {
    fetch("/api/meetings")
      .then((r) => r.json())
      .then((d) => (d.error ? setListError(d.error) : setItems(d.meetings)))
      .catch(() => setListError("L'historique n'a pas pu être chargé. Recharge la page."));
  }, []);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!parsed) {
      return setError("Ce lien n'est pas reconnu. Colle le lien complet d'une réunion Google Meet, Zoom ou Teams.");
    }
    setBusy(true);
    setError("");
    const res = await fetch("/api/bots", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, title, passcode, language }),
    });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(d.error || "Le bot n'a pas pu être envoyé.");
    window.location.href = `/m/${d.platform}/${encodeURIComponent(d.nativeId)}`;
  }

  return (
    <>
      <TopBar onLogout={logout} />
      <main className="wrap">
        <div className="lead">
          <h1>Colle le lien, le bot prend les notes.</h1>
          <p>Il rejoint ta réunion Google Meet, Zoom ou Teams et transcrit chaque intervention en direct.</p>
        </div>

        <form className="dock" onSubmit={send}>
          <div className="dock-row">
            <input
              className="dock-input"
              aria-label="Lien de la réunion"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setError("");
              }}
              placeholder="https://meet.google.com/abc-defg-hij"
              inputMode="url"
              autoComplete="off"
              required
            />
            <button className="btn" disabled={busy || !url.trim()}>
              {busy ? "Envoi du bot…" : "Envoyer le bot"}
            </button>
          </div>

          <div className="dock-meta">
            <span aria-live="polite">
              {parsed ? (
                <span className="detected">
                  <i className={`plat plat-${parsed.platform}`} />
                  {PLATFORM_LABEL[parsed.platform]} détecté
                  {parsed.passcode ? ", code inclus" : ""}
                </span>
              ) : url.trim() ? (
                <span className="detected bad">Lien non reconnu</span>
              ) : (
                "Google Meet, Zoom ou Teams"
              )}
            </span>
            <button type="button" className="btn-link" onClick={() => setShowMore(!showMore)} aria-expanded={showMore}>
              {showMore ? "Masquer les options" : "Titre, langue, code"}
            </button>
          </div>

          {showMore && (
            <div className="more">
              <div className="field">
                <label htmlFor="title">Titre</label>
                <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Revue mensuelle de la zone" />
              </div>
              <div className="field">
                <label htmlFor="lang">Langue parlée</label>
                <select id="lang" value={language} onChange={(e) => setLanguage(e.target.value)}>
                  <option value="fr">Français</option>
                  <option value="en">Anglais</option>
                  <option value="auto">Détection automatique</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="pc">Code secret</label>
                <input id="pc" value={passcode} onChange={(e) => setPasscode(e.target.value)} placeholder="Si absent du lien" />
              </div>
            </div>
          )}
        </form>
        {error && <p className="error" role="alert">{error}</p>}
        <p className="hint">Sur Google Meet, reste dans la réunion et clique sur « Admettre » quand le bot demande à entrer.</p>

        <h2 className="section-title">Réunions transcrites</h2>
        {listError && <p className="error">{listError}</p>}
        {!items && !listError && <p className="empty">Chargement…</p>}
        {items && !items.length && (
          <p className="empty">Aucune réunion pour l'instant. Colle un lien ci-dessus pour envoyer le bot dans ta prochaine réunion.</p>
        )}
        {!!items?.length && (
          <ul className="log">
            {items.map((m) => (
              <li key={m.key}>
                <a href={`/m/${m.platform}/${encodeURIComponent(m.nativeId)}`}>
                  <span className="log-date">{shortDate(m.createdAt)}</span>
                  <span className="log-title">{m.title}</span>
                  <span className="log-plat">
                    <i className={`plat plat-${m.platform}`} />
                    {PLATFORM_LABEL[m.platform] || m.platform}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
