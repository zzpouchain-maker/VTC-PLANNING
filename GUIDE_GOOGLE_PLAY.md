# Guide de publication Google Play — VTC-PLANNING

Votre application **VTC-PLANNING** (`online.barbeiroorganizado.vtcplanning`) est préparée pour être publiée sur le **Google Play Store** avec **0 € de frais serveur** et fonctionne 100 % hors connexion.

---

## Ce qui est déjà prêt dans le projet

- **Identifiant d’application** : `online.barbeiroorganizado.vtcplanning`
- **Manifeste PWA complet (`vite.config.ts`)** : icônes `192×192`, `512×512`, icône adaptative `maskable`, captures d’écran (`narrow` + `wide`), raccourcis Android (`Nouvelle course`, `Calendrier`, `Prochaines courses`) et cache hors ligne de tous les visuels.
- **Visuels Google Play prêts à importer (`public/store/`)** :
  - Icône haute résolution : `public/store/play-icon-512x512.png` (512 × 512 px)
  - Image de présentation (Feature Graphic) : `public/store/feature-graphic-1024x500.png` (1024 × 500 px)
  - Captures d’écran : `public/screenshots/mobile-1080x1920.png` et `public/screenshots/tablet-1280x720.png`
- **Politique de confidentialité** : `public/confidentialite.html` (accessible à `/confidentialite.html`)
- **Lien Digital Asset Links (TWA plein écran sans barre Chrome)** : `public/.well-known/assetlinks.json`

---

## Méthode recommandée (gratuite, sans installer Android Studio) : TWA via PWABuilder

1. **Compiler l’application** :
   ```bash
   npm run build
   ```
2. **Mettre en ligne le dossier `dist/` gratuitement en HTTPS** sur votre domaine `https://barbeiroorganizado.online` (ou gratuitement via Cloudflare Pages, Netlify ou Vercel).
3. **Générer le package Google Play (`.aab`)** :
   - Ouvrez [https://www.pwabuilder.com](https://www.pwabuilder.com)
   - Saisissez l’URL de votre application (ex. `https://barbeiroorganizado.online`)
   - Cliquez sur **Package for stores → Android → Generate Package**
   - Utilisez le Package ID : `online.barbeiroorganizado.vtcplanning`
   - Téléchargez le fichier `.zip` contenant le fichier **`app-release-bundle.aab`** et votre **`assetlinks.json`** signé.
4. **Activer le mode plein écran sans barre d’adresse** :
   - Remplacez `public/.well-known/assetlinks.json` par l’empreinte SHA-256 fournie par PWABuilder (ou par la Google Play Console dans *Configuration → Signature de l’application*).
   - Redéployez le fichier sur `https://barbeiroorganizado.online/.well-known/assetlinks.json`.

---

## Alternative 100 % autonome (sans hébergement web) : Capacitor

Si vous préférez embarquer le code directement dans l’APK/AAB sans même héberger le site web :
1. Installez Capacitor localement sur votre poste :
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/android
   npx cap add android
   npm run build
   npx cap sync android
   npx cap open android
   ```
2. Dans Android Studio : **Build → Generate Signed Bundle / APK → Android App Bundle (.aab)**.

---

## Textes prêts à copier dans la Google Play Console

- **Nom de l’application** : `VTC-PLANNING`
- **Description courte (80 car. max)** :
  `Agenda, réservations, clients et exports PDF 100 % autonome pour chauffeurs VTC.`
- **Description complète** :
  `VTC-PLANNING est l’outil d’organisation autonome conçu pour les chauffeurs VTC indépendants : organisez vos journées, vos courses et vos disponibilités sans abonnement ni connexion permanente.

  Fonctionnalités principales :
  • Tableau de bord du jour avec frise horaire visuelle, prochaine course et graphique hebdomadaire
  • Calendrier complet (Jour, Semaine, Mois) avec code couleur par prestation (Aéroport, Gare, Ville, Mise à disposition, Événement, Loisirs, Longue distance, Entreprise)
  • Détection automatique des chevauchements horaires et gestion du temps de battement
  • Fiches clients reliées à l’historique des courses (appel, SMS et itinéraire en 1 clic)
  • Rappels avant prise en charge et synchronisation gratuite (.ICS / Google Agenda / Outlook)
  • Export PDF professionnel du planning, export CSV et sauvegarde locale JSON

  Confidentialité totale : toutes vos données restent exclusivement sur votre appareil.`
- **URL des règles de confidentialité** : `https://barbeiroorganizado.online/confidentialite.html`
- **Sécurité des données (Data Safety)** :
  - Collecte de données : **Non** (aucune donnée collectée ni partagée avec des tiers).
- **Modèle économique** : Application payante à achat unique (**19,90 €**) ou gratuite selon votre choix sur Google Play Console (frais unique Google Play Developer : 25 $ à l’ouverture du compte, aucun coût récurrent côté application).
