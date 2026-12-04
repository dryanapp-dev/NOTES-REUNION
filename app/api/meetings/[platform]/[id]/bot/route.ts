import { NextResponse } from "next/server";
import { stopBot } from "@/lib/vexa";

type Ctx = { params: Promise<{ platform: string; id: string }> };

// Fait quitter la réunion au bot.
export async function DELETE(_req: Request, { params }: Ctx) {
  const { platform, id } = await params;
  try {
    await stopBot(platform, id);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 502 });
  }
}
