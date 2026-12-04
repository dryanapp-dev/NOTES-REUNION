# Notes de réunion

Un bot rejoint tes réunions Google Meet, Zoom ou Teams à partir du lien et les transcrit en direct, avec le nom de chaque intervenant. La transcription se copie ou se télécharge en un clic, par exemple pour en faire un compte rendu avec Claude.

- **Bot et transcription** : [Vexa](https://vexa.ai)
- **Historique** : Upstash Redis
- **Hébergement** : Vercel (Next.js)

## Déploiement sur Vercel

1. **Créer la clé Vexa** : crée un compte, puis récupère ta clé API dans https://vexa.ai/account.
2. **Importer le dépôt** dans Vercel (Add New > Project > `NOTES-REUNION`).
3. **Ajouter la base** : dans le projet Vercel, va dans Storage > Create > **Upstash for Redis** (offre gratuite) et relie-la au projet. Les variables `KV_REST_API_URL` et `KV_REST_API_TOKEN` sont ajoutées automatiquement.
4. **Variables d'environnement** (Settings > Environment Variables) :

   | Variable | Valeur |
   |---|---|
   | `APP_PASSWORD` | ton mot de passe d'accès |
   | `AUTH_SECRET` | une longue chaîne aléatoire |
   | `VEXA_API_KEY` | clé Vexa |
   | `VEXA_BOT_NAME` | *(facultatif)* nom affiché du bot |
   | `VEXA_API_BASE` | *(facultatif)* à changer seulement si tu auto-héberges Vexa |

5. **Redéployer** (Deployments > Redeploy) pour appliquer les variables.

## Utilisation

1. Colle le lien de la réunion, puis clique sur **Envoyer le bot**.
2. **Google Meet** : admets le bot quand il demande à entrer. **Zoom** : le code secret est lu depuis le lien (`?pwd=`) ou depuis le champ prévu.
3. La transcription s'affiche en direct (rafraîchie toutes les 10 s).
4. À la fin, clique sur **Copier la transcription** ou **Télécharger (.md)**.

Le bot quitte automatiquement la réunion s'il reste seul 5 minutes. Tu peux aussi le faire sortir avec le bouton prévu.

## Test en local

Prérequis : Node.js 20 ou plus récent.

```bash
git clone https://github.com/dryanapp-dev/NOTES-REUNION.git
cd NOTES-REUNION
cp .env.example .env.local   # Windows : copy .env.example .env.local
npm install
npm run dev
```

Dans `.env.local`, remplis seulement `APP_PASSWORD`, `AUTH_SECRET` et `VEXA_API_KEY`. Sans Redis, l'historique est enregistré dans `.data/meetings.json`. Ouvre ensuite http://localhost:3000.

## Confidentialité

Les réunions transitent par Vexa pour la transcription. Préviens les participants de la présence du bot et évite les réunions contenant des données de patients identifiables, sauf si tu auto-héberges Vexa.
