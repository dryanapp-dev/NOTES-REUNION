"use client";
import { use, useCallback, useEffect, useRef, useState } from "react";
import { PLATFORM_LABEL } from "@/lib/meeting-url";
import { TopBar, logout, speakerColor } from "../../../ui";

interface Segment { speaker?: string | null; text: string; start?: number }
interface Meeting { title: string; url: string; createdAt: string }

type Tone = "live" | "wait" | "done" | "fail" | "idle";
const STATUS: Record<string, { tone: Tone; title: string; help?: string }> = {
  requested: { tone: "wait", title: "Bot en route", help: "Il rejoint la réunion d'ici une à deux minutes." },
  joining: { tone: "wait", title: "Le bot rejoint la réunion", help: "Garde la réunion ouverte." },
  awaiting_admission: { tone: "wait", title: "Le bot attend dans la salle d'attente", help: "Clique sur « Admettre » dans ta réunion pour le laisser entrer." },
  active: { tone: "live", title: "Transcription en direct", help: "Le texte s'ajoute ci-dessous toutes les 10 secondes." },
  stopping: { tone: "wait", title: "Le bot quitte la réunion" },
  completed: { tone: "done", title: "Réunion terminée", help: "La transcription est complète." },
  failed: { tone: "fail", title: "Le bot n'a pas pu rejoindre la réunion", help: "Vérifie que la réunion est ouverte et que tu y es présent, puis renvoie le bot depuis l'accueil." },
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
  const endRef = useRef<HTMLDivElement>(null);
  const prevCount = useRef(0);

  const loadTranscript = useCallback(async () => {
    const d = await fetch(`${base}/transcript`).then((r) => r.json()).catch(() => null);
    if (!d) return;
    setError(d.error && !d.segments?.length ? d.error : "");
    setSegments(d.segments || []);
    setStatus(d.status);
  }, [base]);

  useEffect(() => {
    fetch(`${base}/info`).then((r) => r.json()).then((d) => d.meeting && setMeeting(d.meeting)).catch(() => {});
    loadTranscript();
  }, [base, loadTranscript]);

  const live = status == null || LIVE.includes(status);
  useEffect(() => {
    if (!live) return;
    const t = setInterval(loadTranscript, 10000);
    return () => clearInterval(t);
  }, [live, loadTranscript]);

  // Suit le texte qui arrive, seulement si l'utilisateur est déjà en bas de page.
  useEffect(() => {
    if (status === "active" && segments.length > prevCount.current && prevCount.current > 0) {
      const nearBottom = window.innerHeight + window.scrollY > document.body.scrollHeight - 240;
      if (nearBottom) endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
    prevCount.current = segments.length;
  }, [segments.length, status]);

  async function stop() {
    setBusy(true);
    await fetch(`${base}/bot`, { method: "DELETE" });
    setBusy(false);
    loadTranscript();
  }

  const title = meeting?.title || "Réunion";
  const date = meeting
    ? new Date(meeting.createdAt).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" })
    : "";
  const fullText =
    `# ${title}\n${PLATFORM_LABEL[platform] || platform}${date ? `, ${date}` : ""}\n\n` +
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

  const st = status
    ? STATUS[status] ?? { tone: "idle" as Tone, title: `Statut : ${status}` }
    : { tone: "idle" as Tone, title: "Vérification du statut du bot…" };

  return (
    <>
      <TopBar onLogout={logout} />
      <main className="wrap">
        <a className="back" href="/">← Toutes les réunions</a>
        <header className="m-head">
          <h1>{title}</h1>
          <div className="m-sub">
            <span className="log-plat">
              <i className={`plat plat-${platform}`} />
              {PLATFORM_LABEL[platform] || platform}
            </span>
            {date && <span>{date}</span>}
          </div>
        </header>

        <div className={`signal signal-${st.tone}`} role="status">
          <span className="dot" aria-hidden="true" />
          <div>
            <strong>{st.title}</strong>
            {st.help && <p>{st.help}</p>}
            {error && <p className="error" style={{ margin: "6px 0 0" }}>{error}</p>}
          </div>
        </div>

        <section className="script" aria-label="Transcription">
          {!segments.length ? (
            <div className="script-empty">
              <strong>Pas encore de texte</strong>
              Les interventions s'afficheront ici dès que le bot sera dans la réunion.
            </div>
          ) : (
            segments.map((s, i) => {
              const name = s.speaker || "Intervenant";
              return (
                <div className="line" key={i}>
                  <time>{fmt(s.start)}</time>
                  <div>
                    <div className="who">
                      <i style={{ background: speakerColor(name) }} />
                      {name}
                    </div>
                    <p className="said">{s.text}</p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </section>

        <div className="tray">
          <button className="btn" onClick={copy} disabled={!segments.length}>
            {copied ? "Transcription copiée" : "Copier la transcription"}
          </button>
          <button className="btn btn-quiet" onClick={download} disabled={!segments.length}>
            Télécharger (.md)
          </button>
          <span className="spacer" />
          {!!segments.length && <span className="count">{segments.length} interventions</span>}
          {live && status !== null && (
            <button className="btn btn-stop" onClick={stop} disabled={busy}>
              {busy ? "Sortie en cours…" : "Faire quitter le bot"}
            </button>
          )}
        </div>
      </main>
    </>
  );
}
