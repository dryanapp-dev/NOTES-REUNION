import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Notes de réunion",
  description: "Bot de transcription et de compte rendu pour Zoom, Google Meet et Teams",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
