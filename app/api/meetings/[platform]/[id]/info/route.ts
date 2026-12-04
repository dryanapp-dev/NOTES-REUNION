import { NextResponse } from "next/server";
import { getMeeting } from "@/lib/store";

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
