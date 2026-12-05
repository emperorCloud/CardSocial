# CardSocial — Next.js 16 · Neon · Vercel Blob

Panel SMM francophone (paiement manuel Orange Money / MTN MoMo, validation admin, envoi à un fournisseur SMM).

## Stack
- **Next.js 16** (App Router, Turbopack) · React 19 · Tailwind 4
- **Neon Postgres** (`@neondatabase/serverless`) : services, réglages, commandes, reçus, rate limit
- **Vercel Blob** : captures de paiement
- **Vercel Cron** : synchronisation des statuts fournisseur

## Déploiement sur Vercel
1. Poussez ce dossier sur GitHub puis **Add New → Project** sur Vercel (preset Next.js détecté).
2. **Storage → Create → Neon** : `DATABASE_URL` est ajoutée au projet.
3. **Storage → Create → Blob** : `BLOB_READ_WRITE_TOKEN` est ajoutée au projet.
4. Ajoutez les variables restantes (voir `.env.example`) :
   `ADMIN_PASSWORD`, `SESSION_SECRET` (`openssl rand -base64 48`), `CRON_SECRET`, `SMM_API_KEY`, `SMM_API_URL`.
5. Déployez. Le schéma SQL et les services de démonstration sont créés automatiquement au premier appel.
6. Ouvrez `/admin`, connectez-vous, puis **remplacez les numéros marchands** (tant que ce sont ceux de démonstration, `POST /api/orders` répond 503) et corrigez les IDs de services fournisseur (`providerServiceId`) et coûts.

En local : `cp .env.example .env.local`, remplissez-le, puis `npm install && npm run dev`.

## Ce qui a été corrigé par rapport à la version Express
| Problème | Correction |
|---|---|
| Prise de contrôle admin (`claim-passcode`) | Route supprimée ; mot de passe uniquement via `ADMIN_PASSWORD` (≥ 10 car.), `SESSION_SECRET` obligatoire |
| Pas de rate limit sur le login | 8 essais / 15 min / IP, stocké en base ; session = cookie `httpOnly`, `SameSite=Strict`, 12 h ; changer le mot de passe invalide les sessions |
| Double dispatch / `reject` sans garde | Transitions atomiques SQL (`UPDATE … WHERE status IN (…)`) : un seul envoi possible par commande |
| Perte de commandes (réécriture du fichier JSON) | Vraie base Postgres, plus de lecture-modification-écriture globale |
| `receiptUrl` arbitraire | Le reçu doit exister dans la table `receipts` (téléversé via `/api/upload`, magic bytes vérifiés) |
| Réutilisation d'une capture / d'une référence | Index uniques (hash SHA-256 de l'image, référence SMS) sur les commandes non rejetées |
| Mock par défaut | Mode LIVE par défaut ; `SMM_MOCK_MODE=true` refusé en production (sauf `ALLOW_MOCK_IN_PROD=true`) |
| Codes de suivi séquentiels (`CMD-2026-0015`) | Codes aléatoires `CS-XXXXXXXX` (32⁸ combinaisons) + rate limit sur le suivi |
| Lien cible non vérifié | https obligatoire + domaine cohérent avec la plateforme du service |
| SSRF partiel | Résolution DNS + blocage des IP privées/réservées, `redirect: 'error'`, https:443 uniquement |
| Vente à perte | Tarif de vente ≤ coût fournisseur refusé à l'enregistrement d'un service |
| Clé API SMM en base | Uniquement en variable d'environnement |
| Remboursements invisibles | Statut fournisseur annulé/remboursé → `FAILED` avec note « remboursement client à traiter » |
| Stockage local / serveur Express | Fichiers sur Blob, base Neon, routes API Next |
| Firebase (code mort), brouillon de règles | Supprimés |

## Points d'attention
- **Cron** : `vercel.json` programme un passage quotidien (compatible plan Hobby). En plan Pro, passez à `*/5 * * * *`. Entre-temps, le suivi client et le bouton « Synchroniser » de l'admin rafraîchissent les statuts (max 1 appel fournisseur / 20 s / commande).
- **Captures** : stockées en Blob *public* avec URL non devinable ; elles peuvent contenir des numéros de téléphone. Limite d'envoi 4 Mo (limite Vercel) : le navigateur compresse automatiquement les images plus lourdes.
- **Timeout fournisseur** : la commande passe en `FAILED` avec l'avertissement « vérifiez le panneau avant de relancer » (elle a pu être créée chez le fournisseur). Un envoi resté en `DISPATCHING` > 10 min est basculé en `FAILED` par le cron.
- **Vérification du paiement** : toujours manuelle (capture + référence). Pour des volumes réels, envisagez un agrégateur Mobile Money.
- Les composants UI sont ceux de la version d'origine (`AdminPage` reste volumineux).
