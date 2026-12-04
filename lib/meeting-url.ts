export type Platform = "google_meet" | "zoom" | "teams";

export interface ParsedMeeting {
  platform: Platform;
  nativeId: string;
  passcode?: string;
}

/** Extrait la plateforme et l'identifiant natif depuis un lien de réunion. */
export function parseMeetingUrl(raw: string): ParsedMeeting | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();

  if (host === "meet.google.com") {
    const m = url.pathname.match(/^\/([a-z]{3}-[a-z]{4}-[a-z]{3})/i);
    return m ? { platform: "google_meet", nativeId: m[1].toLowerCase() } : null;
  }

  if (host === "zoom.us" || host.endsWith(".zoom.us")) {
    const m = url.pathname.match(/\/(?:j|wc\/join|wc|s)\/(\d{9,12})/);
    if (!m) return null;
    const pwd = url.searchParams.get("pwd") ?? undefined;
    return { platform: "zoom", nativeId: m[1], passcode: pwd };
  }

  if (host.endsWith("teams.microsoft.com") || host.endsWith("teams.live.com")) {
    const m = url.pathname.match(/\/meet\/(\d+)/);
    if (!m) return null;
    const p = url.searchParams.get("p") ?? undefined;
    return { platform: "teams", nativeId: m[1], passcode: p };
  }

  return null;
}

export const PLATFORM_LABEL: Record<string, string> = {
  google_meet: "Google Meet",
  zoom: "Zoom",
  teams: "Teams",
};
