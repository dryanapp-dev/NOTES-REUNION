"use client";
import { use, useCallback, useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { PLATFORM_LABEL } from "@/lib/meeting-url";

interface Segment { speaker?: string | null; text: string; start?: number }
interface Meeting { title: string; url: string; createdAt: string; summary?: string; summaryAt?: string }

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
  const [tab, setTab] = useState<"transcript" | "summary">("transcript");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadTranscript = useCallback(async () => {
    const d = await fetch(`${base}/transcript`).then((r) => r.json()).catch(() => null);
    if (!d) return;
    if (d.error && !d.segments?.length) setError(d.error);
    else setError("");
    setSegments(d.segments || []);
    setStatus(d.status);
  }, [base]);

  useEffect(() => {
    fetch(`${base}/summary`).then((r) => r.json()).then((d) => {
      if (d.meeting) {
        setMeeting(d.meeting);
        if (d.meeting.summary) setTab("summary");
      }
    });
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

  async function makeSummary() {
    setBusy(true);
    setError("");
    const res = await fetch(`${base}/summary`, { method: "POST" });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(d.error || "Erreur");
    setMeeting(d.meeting);
    setTab("summary");
  }

  function download(name: string, content: string) {
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const transcriptText = segments.map((s) => `[${fmt(s.start)}] ${s.speaker || "Intervenant"} : ${s.text}`).join("\n");
  const slug = (meeting?.title || "reunion").replace(/[^\p{L}\p{N} _-]/gu, "").trim().replace(/\s+/g, "_");

  return (
    <main>
      <header className="top">
        <div>
          <a href="/">← Réunions</a>
          <h1>{meeting?.title || "Réunion"}</h1>
          <span className="muted">
            {PLATFORM_LABEL[platform] || platform} · {id}
            {meeting && ` · ${new Date(meeting.createdAt).toLocaleString("fr-FR")}`}
          </span>
        </div>
      </header>

      <div className="card">
        <strong>{status ? STATUS_LABEL[status] || status : "Statut en cours de vérification…"}</strong>
        {error && <p className="error">{error}</p>}
        <div className="actions">
          <button onClick={makeSummary} disabled={busy || !segments.length}>
            {busy ? "Traitement…" : meeting?.summary ? "Régénérer le compte rendu" : "Générer le compte rendu"}
          </button>
          {live && <button className="danger" onClick={stop} disabled={busy}>Faire quitter le bot</button>}
        </div>
      </div>

      <div className="tabs">
        <button className={tab === "transcript" ? "" : "ghost"} onClick={() => setTab("transcript")}>
          Transcription ({segments.length})
        </button>
        <button className={tab === "summary" ? "" : "ghost"} onClick={() => setTab("summary")} disabled={!meeting?.summary}>
          Compte rendu
        </button>
      </div>

      {tab === "transcript" && (
        <div className="card">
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
          {!!segments.length && (
            <div className="actions">
              <button className="ghost" onClick={() => navigator.clipboard.writeText(transcriptText)}>Copier</button>
              <button className="ghost" onClick={() => download(`${slug}_transcription.md`, transcriptText)}>Télécharger</button>
            </div>
          )}
        </div>
      )}

      {tab === "summary" && meeting?.summary && (
        <div className="card">
          <div className="md">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{meeting.summary}</ReactMarkdown>
          </div>
          <div className="actions">
            <button className="ghost" onClick={() => navigator.clipboard.writeText(meeting.summary!)}>Copier</button>
            <button className="ghost" onClick={() => download(`${slug}_compte_rendu.md`, `# ${meeting.title}\n\n${meeting.summary}`)}>
              Télécharger
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
