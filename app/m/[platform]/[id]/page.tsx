"use client";
import { use, useCallback, useEffect, useState } from "react";
import { PLATFORM_LABEL } from "@/lib/meeting-url";

interface Segment { speaker?: string | null; text: string; start?: number }
interface Meeting { title: string; url: string; createdAt: string }

const STATUS_LABEL: Record<string, string> = {
  requested: "Bot demandé",
  joining: "Le bot rejoint la réunion…",
  awaiting_admission: "En attente d'admission : accepte le bot dans la réunion",
  active: "Bot présent, transcription en cours",
  stopping: "Le bot quitte la réunion…",
  completed: "Réunion terminée",
  failed: "Échec du bot",
};
const LIVE = ["requested", "joining", "awaiting_admission", "active", "stopping"];

function fmt(sec?: number) {
  if (sec == null) return "";
  const s = Math.floor(sec), m = Math.floor(s / 60), r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export default function MeetingPage({ params }: { params: Promise<{ platform: string; id: string }> }) {
  const { platform, id: rawId } = use(params);
  const id = decodeURIComponent(rawId);
  const base = `/api/meetings/${platform}/${encodeURIComponent(id)}`;

  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const loadTranscript = useCallback(async () => {
    const d = await fetch(`${base}/transcript`).then((r) => r.json()).catch(() => null);
    if (!d) return;
    if (d.error && !d.segments?.length) setError(d.error);
    else setError("");
    setSegments(d.segments || []);
    setStatus(d.status);
  }, [base]);

  useEffect(() => {
    fetch(`${base}/info`).then((r) => r.json()).then((d) => d.meeting && setMeeting(d.meeting)).catch(() => {});
    loadTranscript();
  }, [base, loadTranscript]);

  // Rafraîchit toutes les 10 s tant que le bot est en réunion.
  const live = status == null || LIVE.includes(status);
  useEffect(() => {
    if (!live) return;
    const t = setInterval(loadTranscript, 10000);
    return () => clearInterval(t);
  }, [live, loadTranscript]);

  async function stop() {
    setBusy(true);
    await fetch(`${base}/bot`, { method: "DELETE" });
    setBusy(false);
    loadTranscript();
  }

  const title = meeting?.title || "Réunion";
  const date = meeting ? new Date(meeting.createdAt).toLocaleString("fr-FR") : "";
  const fullText =
    `# ${title}\n${PLATFORM_LABEL[platform] || platform}${date ? ` · ${date}` : ""}\n\n` +
    segments.map((s) => `[${fmt(s.start)}] ${s.speaker || "Intervenant"} : ${s.text}`).join("\n");
  const slug = title.replace(/[^\p{L}\p{N} _-]/gu, "").trim().replace(/\s+/g, "_") || "reunion";

  async function copy() {
    await navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function download() {
    const blob = new Blob([fullText], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${slug}_transcription.md`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <main>
      <header className="top">
        <div>
          <a href="/">← Réunions</a>
          <h1>{title}</h1>
          <span className="muted">
            {PLATFORM_LABEL[platform] || platform} · {id}
            {date && ` · ${date}`}
          </span>
        </div>
      </header>

      <div className="card">
        <strong>{status ? STATUS_LABEL[status] || status : "Statut en cours de vérification…"}</strong>
        {error && <p className="error">{error}</p>}
        <div className="actions">
          <button onClick={copy} disabled={!segments.length}>{copied ? "Copié ✓" : "Copier la transcription"}</button>
          <button className="ghost" onClick={download} disabled={!segments.length}>Télécharger (.md)</button>
          {live && <button className="danger" onClick={stop} disabled={busy}>Faire quitter le bot</button>}
        </div>
      </div>

      <div className="card">
        <h2>Transcription ({segments.length})</h2>
        {!segments.length && <p className="muted">Aucun texte pour l'instant. La transcription apparaît ici en direct.</p>}
        <div className="transcript">
          {segments.map((s, i) => (
            <div className="seg" key={i}>
              <time>{fmt(s.start)}</time>
              <b>{s.speaker || "Intervenant"}</b>
              {s.text}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
