import type { Platform } from "./meeting-url";

const BASE = () => (process.env.VEXA_API_BASE || "https://api.cloud.vexa.ai").replace(/\/$/, "");

async function vexa(path: string, init: RequestInit = {}) {
  const key = process.env.VEXA_API_KEY;
  if (!key) throw new Error("VEXA_API_KEY manquant");
  const res = await fetch(`${BASE()}${path}`, {
    ...init,
    headers: { "X-API-Key": key, "Content-Type": "application/json", ...(init.headers || {}) },
    cache: "no-store",
  });
  const text = await res.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  if (!res.ok) {
    const detail = typeof body === "object" && body && "detail" in body ? JSON.stringify((body as any).detail) : text;
    throw new Error(`Vexa ${res.status} : ${detail || res.statusText}`);
  }
  return body as any;
}

export function sendBot(opts: {
  platform: Platform;
  nativeId: string;
  meetingUrl: string;
  passcode?: string;
  language?: string;
}) {
  return vexa("/bots", {
    method: "POST",
    body: JSON.stringify({
      platform: opts.platform,
      native_meeting_id: opts.nativeId,
      ...(opts.passcode ? { passcode: opts.passcode } : {}),
      ...(opts.language ? { language: opts.language } : {}),
      bot_name: process.env.VEXA_BOT_NAME || "Assistant de notes",
      automatic_leave: { max_time_left_alone: 5 * 60 * 1000 },
    }),
  });
}

export function stopBot(platform: string, nativeId: string) {
  return vexa(`/bots/${encodeURIComponent(platform)}/${encodeURIComponent(nativeId)}`, { method: "DELETE" });
}

export interface Segment {
  speaker?: string | null;
  text: string;
  start?: number;
  end?: number;
  completed?: boolean;
}

export async function getTranscript(platform: string, nativeId: string) {
  const data = await vexa(`/transcripts/${encodeURIComponent(platform)}/${encodeURIComponent(nativeId)}`);
  const segments: Segment[] = Array.isArray(data?.segments) ? data.segments : [];
  const status: string | undefined = data?.status ?? data?.meeting?.status;
  return { segments, status };
}

/** Statut du bot, si Vexa le fournit (forme de réponse tolérante). */
export async function getBotStatus(platform: string, nativeId: string): Promise<string | undefined> {
  try {
    const data = await vexa("/bots/status");
    const list: any[] = Array.isArray(data) ? data : data?.running_bots ?? data?.bots ?? [];
    const hit = list.find(
      (b) => (b.native_meeting_id ?? b.meeting_id) === nativeId && (!b.platform || b.platform === platform),
    );
    return hit?.status ?? (hit ? "active" : undefined);
  } catch {
    return undefined;
  }
}

/** Fusionne les segments consécutifs d'un même intervenant et ignore les brouillons. */
export function cleanSegments(segments: Segment[]): Segment[] {
  const done = segments.filter((s) => s.completed !== false && s.text?.trim());
  done.sort((a, b) => (a.start ?? 0) - (b.start ?? 0));
  const out: Segment[] = [];
  for (const s of done) {
    const last = out[out.length - 1];
    if (last && (last.speaker || "") === (s.speaker || "")) {
      last.text = `${last.text} ${s.text.trim()}`;
      last.end = s.end;
    } else {
      out.push({ ...s, text: s.text.trim() });
    }
  }
  return out;
}

export function fmtTime(sec?: number) {
  if (sec == null) return "";
  const s = Math.floor(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const mm = String(m).padStart(2, "0");
  const rr = String(r).padStart(2, "0");
  return h ? `${h}:${mm}:${rr}` : `${mm}:${rr}`;
}

export function transcriptToText(segments: Segment[]) {
  return segments
    .map((s) => `[${fmtTime(s.start)}] ${s.speaker || "Intervenant"} : ${s.text}`)
    .join("\n");
}
