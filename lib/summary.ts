import Anthropic from "@anthropic-ai/sdk";

const SYSTEM = `Tu es un assistant chargé de rédiger des comptes rendus de réunion professionnels, en français.
Règles :
- Appuie-toi uniquement sur la transcription fournie. N'invente ni décision, ni responsable, ni échéance.
- Si une information manque (responsable, date), écris « non précisé ».
- La transcription automatique peut contenir des erreurs : corrige les fautes évidentes sans changer le sens, et signale les passages incompréhensibles.
- Style sobre et factuel, phrases courtes.`;

const FORMAT = `Produis le compte rendu en Markdown avec exactement ces sections :

## Résumé
3 à 5 phrases sur l'objet et l'issue de la réunion.

## Participants
Liste des intervenants identifiés.

## Points discutés
Un sous-titre (###) par sujet, avec les points clés en puces.

## Décisions
Liste numérotée. « Aucune décision formelle » s'il n'y en a pas.

## Actions à mener
Tableau : | Action | Responsable | Échéance |

## Questions en suspens
Points non tranchés ou à clarifier.`;

export async function summarize(opts: { title: string; transcript: string }) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("ANTHROPIC_API_KEY manquant");
  const client = new Anthropic({ apiKey: key });
  const msg = await client.messages.create({
    model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
    max_tokens: 4000,
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: `Réunion : ${opts.title}\n\n<transcription>\n${opts.transcript}\n</transcription>\n\n${FORMAT}`,
      },
    ],
  });
  return msg.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();
}
