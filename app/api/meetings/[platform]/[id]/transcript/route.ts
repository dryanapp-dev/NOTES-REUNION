import { NextResponse } from "next/server";
import { cleanSegments, getBotStatus, getTranscript } from "@/lib/vexa";

type Ctx = { params: Promise<{ platform: string; id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { platform, id } = await params;
  try {
    const [{ segments, status }, botStatus] = await Promise.all([
      getTranscript(platform, id),
      getBotStatus(platform, id),
    ]);
    return NextResponse.json({ segments: cleanSegments(segments), status: botStatus ?? status ?? null });
  } catch (e: any) {
    return NextResponse.json({ error: e.message, segments: [] }, { status: 502 });
  }
}
