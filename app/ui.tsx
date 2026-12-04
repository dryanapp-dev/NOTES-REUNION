"use client";

export function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="var(--indigo-ink)" strokeWidth="2.4" strokeLinecap="round">
        <path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2" />
      </svg>
    </span>
  );
}

export function TopBar({ onLogout }: { onLogout?: () => void }) {
  return (
    <div className="bar">
      <a className="brand" href="/">
        <BrandMark />
        Notes de réunion
      </a>
      {onLogout && (
        <button className="btn-link" onClick={onLogout}>
          Se déconnecter
        </button>
      )}
    </div>
  );
}

export async function logout() {
  await fetch("/api/logout", { method: "POST" });
  window.location.href = "/login";
}

// Couleur stable par intervenant, lisible en clair et en sombre.
const SPEAKER_COLORS = ["#3446a8", "#1a7f5a", "#b0417a", "#b26a00", "#2b7ea1", "#7a4fc9"];
export function speakerColor(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return SPEAKER_COLORS[h % SPEAKER_COLORS.length];
}
