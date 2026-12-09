# MELKI — Immobilier · Vente & Location

Plateforme de vente et location de biens immobiliers en Algérie (arabe, français, anglais).

**Site et téléchargement : https://melki.surge.sh** · application web : https://melki.surge.sh/app/ (copie sur https://lckmed47-lab.github.io/melki/)

Mettre à jour melki.surge.sh (page d'accueil `landing/` + application) : `npm.cmd run deploy:surge`

- **Frontend** : React + Vite (PWA installable), Leaflet / OpenStreetMap
- **Backend** : Supabase (Auth, Postgres + RLS, Storage, Realtime)

## Fonctionnalités
- Deux espaces : chercheur (achat / location) et propriétaire, plus un panneau d'administration
- Publication d'annonce en 5 étapes : type, localisation sur carte, caractéristiques, documents (livret foncier, acte notarié, permis, certificat de conformité, acte sous seing privé / procuration) avec pièces jointes privées, photos et prix
- Vérification par l'administration (annonces + identité) et badge « Vérifié par MELKI »
- Statuts disponible / loué / vendu, historique transparent, notifications (favoris, prix, statut)
- Recherche avancée (wilaya, commune, budget, surface, chambres, étage, ascenseur, garage, état, facilités) et alertes enregistrées
- Carte interactive avec zone de recherche, « autour de moi » et services à proximité (OpenStreetMap)
- Comparaison de 2 à 3 biens, estimation de prix MELKI, calculateur de frais (achat / location)
- Messagerie en temps réel et demandes de visite (jour + créneau)

## Application Android
- **APK** : https://github.com/lckmed47-lab/melki/releases/latest (construit gratuitement par GitHub Actions à chaque tag `v*`, workflow `android.yml`).
- **iPhone** : ouvrir le site dans Safari → Partager → « Sur l'écran d'accueil ».
- Signature : si les secrets `ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` existent, l'APK est signé avec cette clé permanente ; sinon une clé de débogage (gardée en cache) est utilisée.

## Gratuit de bout en bout
- Site : GitHub Pages · Base de données, comptes, photos : Supabase (offre gratuite)
- `keepalive.yml` lit la base tous les 3 jours pour éviter la mise en pause du projet gratuit.
- Photos de démonstration : Wikimedia Commons (voir `public/demo/CREDITS.md`).

## Démarrer en local
```bash
npm install
npm run dev
npm test        # tests unitaires (Vitest)
```

Tests base de données : exécuter les blocs de `supabase/tests/*.sql` dans l'éditeur SQL Supabase (tout est annulé à la fin).

## Base de données
Les migrations SQL sont dans `supabase/migrations/`. Les annonces de démonstration (`is_demo = true`) peuvent être supprimées depuis l'admin.

Donner le rôle administrateur à un compte (éditeur SQL Supabase) :
```sql
update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'votre@email');
```

## Déploiement
Chaque push sur `main` construit et publie le site sur GitHub Pages (`.github/workflows/deploy.yml`).
