# Notes de réunion

Un bot rejoint tes réunions Google Meet, Zoom ou Teams à partir du lien, transcrit en direct, puis rédige un compte rendu en français (résumé, décisions, actions, questions en suspens).

- **Bot et transcription** : [Vexa](https://vexa.ai)
- **Compte rendu** : API Claude (Anthropic)
- **Historique** : Upstash Redis
- **Hébergement** : Vercel (Next.js)

## Déploiement sur Vercel

1. **Créer les clés**
   - Vexa : crée un compte, puis récupère ta clé API dans https://vexa.ai/account.
   - Anthropic : crée une clé sur https://console.anthropic.com et ajoute du crédit.
2. **Importer le dépôt** dans Vercel (Add New > Project > `NOTES-REUNION`).
3. **Ajouter la base** : dans le projet Vercel, va dans Storage > Create > **Upstash for Redis** (offre gratuite) et relie-la au projet. Les variables `KV_REST_API_URL` et `KV_REST_API_TOKEN` sont ajoutées automatiquement.
4. **Variables d'environnement** (Settings > Environment Variables) :

   | Variable | Valeur |
   |---|---|
   | `APP_PASSWORD` | ton mot de passe d'accès |
   | `AUTH_SECRET` | une longue chaîne aléatoire |
   | `VEXA_API_KEY` | clé Vexa |
   | `ANTHROPIC_API_KEY` | clé Anthropic |
   | `VEXA_BOT_NAME` | *(facultatif)* nom affiché du bot |
   | `ANTHROPIC_MODEL` | *(facultatif)* par défaut `claude-sonnet-5-5` |
   | `VEXA_API_BASE` | *(facultatif)* à changer seulement si tu auto-héberges Vexa |

5. **Redéployer** (Deployments > Redeploy) pour appliquer les variables.

## Utilisation

1. Colle le lien de la réunion, puis clique sur **Envoyer le bot**.
2. **Google Meet** : admets le bot quand il demande à entrer. **Zoom** : le code secret est lu depuis le lien (`?pwd=`) ou depuis le champ prévu.
3. La transcription s'affiche en direct (rafraîchie toutes les 10 s).
4. À la fin, clique sur **Générer le compte rendu**. Tu peux ensuite le copier ou le télécharger en Markdown.

Le bot quitte automatiquement la réunion s'il reste seul 5 minutes. Tu peux aussi le faire sortir avec le bouton prévu.

## Développement local

```bash
cp .env.example .env.local   # puis remplis les valeurs
npm install
npm run dev
```

## Confidentialité

Les réunions transitent par Vexa (transcription) et Anthropic (compte rendu). Préviens les participants de la présence du bot et évite les réunions contenant des données de patients identifiables, sauf si tu auto-héberges Vexa.
