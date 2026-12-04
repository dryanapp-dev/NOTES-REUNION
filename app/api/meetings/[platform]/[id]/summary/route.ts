import { NextResponse } from "next/server";
import { cleanSegments, getTranscript, transcriptToText } from "@/lib/vexa";
import { getMeeting, saveMeeting } from "@/lib/store";
import { summarize } from "@/lib/summary";

export const maxDuration = 300;

type Ctx = { params: Promise<{ platform: string; id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { platform, id } = await params;
  try {
    const m = await getMeeting(`${platform}:${id}`);
    if (!m) return NextResponse.json({ error: "Réunion introuvable" }, { status: 404 });
    return NextResponse.json({ meeting: m });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

// Génère (ou régénère) le compte rendu à partir de la transcription.
export async function POST(_req: Request, { params }: Ctx) {
  const { platform, id } = await params;
  try {
    const key = `${platform}:${id}`;
    const meeting = await getMeeting(key);
    if (!meeting) return NextResponse.json({ error: "Réunion introuvable" }, { status: 404 });

    const { segments } = await getTranscript(platform, id);
    const clean = cleanSegments(segments);
    if (!clean.length) {
      return NextResponse.json({ error: "La transcription est vide pour le moment." }, { status: 400 });
    }
    const summary = await summarize({ title: meeting.title, transcript: transcriptToText(clean) });
    const updated = { ...meeting, summary, summaryAt: new Date().toISOString() };
    await saveMeeting(updated);
    return NextResponse.json({ meeting: updated });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 502 });
  }
}
