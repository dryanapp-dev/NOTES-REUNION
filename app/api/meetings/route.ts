import { NextResponse } from "next/server";
import { listMeetings } from "@/lib/store";

export async function GET() {
  try {
    const meetings = await listMeetings();
    return NextResponse.json({
      meetings: meetings.map(({ summary, ...m }) => ({ ...m, hasSummary: !!summary })),
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
