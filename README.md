# CardSocial — Next.js 16 · Neon · Vercel Blob

Boutique de boost de visibilité (TikTok, Instagram, Facebook, YouTube) avec paiement manuel Orange Money / MTN MoMo,
validation par l'administrateur et envoi automatique à un ou plusieurs fournisseurs SMM.

## Déploiement sur Vercel (10 minutes)
1. Poussez ce dossier sur GitHub, puis **Add New → Project** sur Vercel.
2. **Storage → Create → Neon** puis **Storage → Create → Blob** : `DATABASE_URL` et `BLOB_READ_WRITE_TOKEN` sont ajoutées seules.
3. Ajoutez les variables du fichier `.env.example` (section « Obligatoires » + `NEXT_PUBLIC_SITE_URL`).
   - **`CRON_SECRET`** : vous l'inventez vous-même. Générez-la avec `openssl rand -hex 32` (ou `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`),
     collez-la dans Vercel → Settings → Environment Variables. Vercel l'envoie ensuite automatiquement au cron : vous n'avez rien d'autre à faire.
   - Même principe pour `SESSION_SECRET` et `ENCRYPTION_KEY`.
4. Déployez. Le schéma et les services de démonstration se créent au premier appel.
5. Ouvrez **`https://votre-site/<ADMIN_PATH>`**, connectez-vous, puis :
   1. **Réglages** : remplacez les numéros Orange Money / MoMo (tant qu'ils sont ceux de démonstration, les commandes sont refusées) et le WhatsApp support.
   2. **Fournisseurs** : ajoutez vos panneaux SMM (nom, URL d'API, clé), cliquez « Tester / solde ».
   3. **Fournisseurs → Importer des services** : cherchez dans le catalogue du fournisseur, cliquez « Utiliser » : le service est pré-rempli (ID, coût converti en FCFA, quantités, prix suggéré).
   4. **Services** : ajustez, activez, et supprimez les services de démonstration.

## Plusieurs fournisseurs SMM
- Chaque **service** est rattaché à un **fournisseur** (menu déroulant dans le formulaire de service).
- Les **clés API** sont chiffrées (AES-256-GCM) en base ; elles ne sont jamais renvoyées au navigateur (masque `abc••••xyz`).
- Une commande mémorise le fournisseur utilisé à l'envoi : changer le fournisseur d'un service n'affecte pas les commandes en cours.
- Champ « valeur d'1 unité en FCFA » : si le panneau facture en USD, mettez par ex. 600 ; l'import convertit le coût en FCFA automatiquement.
- `SMM_API_URL` + `SMM_API_KEY` sont facultatives : elles créent un premier fournisseur « principal » au tout premier démarrage.

## Page admin secrète
- Aucun lien vers l'admin sur le site, ni dans le sitemap, ni dans `robots.txt`.
- Elle n'existe que sous `/<ADMIN_PATH>` ; l'URL interne répond 404 ; sans `ADMIN_PATH` valide, elle est introuvable.
- En plus : mot de passe, 8 essais / 15 min / IP, cookie `httpOnly` + `SameSite=Strict`, en-têtes `noindex`.
- Changez `ADMIN_PATH` à tout moment dans Vercel (redéployer) pour « changer l'adresse ».

## SEO déjà en place
- `metadataBase`, canonical, Open Graph / Twitter Card (image 1200×630 avec votre logo), favicon / icône Apple / manifest PWA.
- `sitemap.xml` et `robots.txt` générés ; pages de suivi et d'admin exclues de l'indexation.
- Pages d'atterrissage dédiées : `/tiktok`, `/instagram`, `/facebook`, `/youtube` (contenu unique, tarifs, FAQ).
- Données structurées JSON-LD : Organization, WebSite, FAQPage, BreadcrumbList, Service/AggregateOffer, ItemList (prix en XAF).
- HTML sémantique, vrais liens `<Link>` (explorables par Google), rendu serveur, polices optimisées, images optimisées.

À faire après la mise en ligne : ajouter votre domaine, renseigner `NEXT_PUBLIC_SITE_URL`, déclarer `https://votre-domaine/sitemap.xml`
dans **Google Search Console** (et Bing Webmaster Tools), puis demander l'indexation de l'accueil.

## Sécurité (corrections de la version Express)
Admin sans « premier arrivé » · rate limit login/upload/commande/suivi (en base) · transitions de statut atomiques (pas de double envoi) ·
reçus validés côté serveur + anti-réutilisation (SHA-256 de l'image, référence SMS) · mode simulation interdit en production ·
codes de suivi aléatoires `CS-XXXXXXXX` · lien cible contrôlé par plateforme · SSRF (DNS + IP privées bloquées) · refus de vente à perte.

## Notes
- **Cron** : `vercel.json` = 1 passage / jour (plan Hobby). En plan Pro : `*/5 * * * *`. Le suivi client et le bouton « Synchroniser » rafraîchissent aussi les statuts.
- **Captures** : limite Vercel ≈ 4,5 Mo ; le navigateur compresse automatiquement. Stockage Blob public, URL non devinable.
- **Timeout fournisseur** : commande en `FAILED` avec l'avertissement « vérifier chez le fournisseur avant de relancer ».
- Les « Conditions de service » sont un modèle générique : faites-les relire avant mise en production.
- Développement local : `cp .env.example .env.local`, renseignez-le, puis `npm install && npm run dev`.
