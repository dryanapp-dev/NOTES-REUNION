import { NextResponse } from "next/server";
import { parseMeetingUrl } from "@/lib/meeting-url";
import { sendBot } from "@/lib/vexa";
import { saveMeeting } from "@/lib/store";

// Envoie le bot dans une réunion à partir de son lien.
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const url = String(body.url || "").trim();
    const title = String(body.title || "").trim();
    const language = String(body.language || "fr");
    const parsed = parseMeetingUrl(url);
    if (!parsed) {
      return NextResponse.json(
        { error: "Lien non reconnu. Colle un lien Google Meet, Zoom ou Teams complet." },
        { status: 400 },
      );
    }
    const passcode = String(body.passcode || "").trim() || parsed.passcode;

    await sendBot({
      platform: parsed.platform,
      nativeId: parsed.nativeId,
      meetingUrl: url,
      passcode,
      language: language === "auto" ? undefined : language,
    });

    const key = `${parsed.platform}:${parsed.nativeId}`;
    await saveMeeting({
      key,
      platform: parsed.platform,
      nativeId: parsed.nativeId,
      url,
      title: title || `Réunion du ${new Date().toLocaleDateString("fr-FR")}`,
      language,
      createdAt: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true, platform: parsed.platform, nativeId: parsed.nativeId });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Erreur" }, { status: 502 });
  }
}
