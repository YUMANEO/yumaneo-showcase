# Yumaneo

**Application mobile de recrutement et de signature de contrats pour le secteur médico-social.**

Les établissements du médico-social (foyers, MECS, structures d'accueil) peinent à recruter et cherchent en permanence des remplaçants. Yumaneo leur permet d'inviter leurs équipes, de gérer leurs remplaçants et de faire signer les contrats CDD et CDI directement depuis l'application. C'est l'établissement qui paie.

> Le code source est privé : ce dépôt présente le produit, son architecture et la façon dont il est construit. Une sélection de fichiers réels est dans [`extraits/`](extraits/), et je peux montrer le reste du code en entretien.

Conçu et développé par **Evan Badri**, développeur web et éducateur en protection de l'enfance.

---

## Aperçu de l'application

Maquettes des écrans principaux, côté remplaçant.

<p align="center">
  <img src="screenshots/accueil.png" alt="Accueil : missions près de chez soi" width="200">
  <img src="screenshots/carte.png" alt="Carte des missions" width="200">
  <img src="screenshots/mission.png" alt="Détail d'une mission" width="200">
  <img src="screenshots/signature.png" alt="Signature du CDD dans l'app" width="200">
</p>

<p align="center"><em>Accueil · Carte des missions · Détail d'une mission · Signature du CDD</em></p>

---

## Stack technique

### Application mobile

| Rôle | Outil |
| --- | --- |
| Framework | Expo (React Native) |
| Langage | TypeScript (strict) |
| Navigation | Expo Router |
| Styles | NativeWind + design system maison |
| Formulaires et validation | React Hook Form + Zod |
| Données serveur | TanStack Query + supabase-js |
| Session | expo-secure-store |
| Tests | Jest, React Native Testing Library, Maestro (end-to-end) |
| Builds | EAS (Expo Application Services) |

### Backend

| Rôle | Outil |
| --- | --- |
| Base de données | Supabase : PostgreSQL + PostGIS, hébergée dans l'UE |
| Sécurité des données | Row Level Security (RLS) testée avec pgTAP |
| Authentification | Supabase Auth : e-mail, Google (Apple à venir) |
| Logique serveur | Edge Functions en TypeScript sur Deno |
| E-mails transactionnels | Brevo |
| Notifications push | API Expo, déclenchées par pg_cron |
| Tâches planifiées | pg_cron (envoi des push, purge nocturne des documents) |

---

## Architecture

```
┌──────────────────────────┐        ┌───────────────────────────────────────┐
│  App mobile (Expo / RN)  │  JWT   │              Supabase (UE)            │
│                          │ ─────▶ │                                       │
│  Expo Router             │        │  Auth ── PostgreSQL + PostGIS + RLS   │
│  TanStack Query          │        │              │                        │
│  supabase-js             │ ◀───── │  Edge Functions (Deno, TypeScript)    │
└──────────────────────────┘        │   ├─ register-establishment           │
            ▲                       │   ├─ invite-member ──▶ Brevo (e-mail) │
            │ push                  │   ├─ geocode ──▶ Géoplateforme IGN    │
            │                       │   └─ dispatch-push ◀── pg_cron        │
     API Expo Push ◀────────────────┴───────────────────────────────────────┘
```

Le backend est la source de vérité du contrat d'API : les types TypeScript sont générés depuis le schéma de la base et recopiés côté mobile.

---

## Fonctionnalités en place

- **Inscription d'un établissement**, qui devient administrateur de son espace.
- **Invitation des membres** par e-mail, avec permissions et groupes ; le lien ouvre directement l'application (lien profond).
- **Authentification** par e-mail et par Google, réinitialisation du mot de passe.
- **Autocomplétion d'adresses** via la Géoplateforme de l'IGN.
- **Notifications push** sécurisées.
- **Purge automatique des documents** chaque nuit.

**En cours :** signature des contrats CDD/CDI dans l'application, connexion Apple, publication sur l'App Store et Google Play.

---

## Qualité et méthode

- **TypeScript strict** de bout en bout, lint et vérification de types sur chaque changement.
- **Tests à plusieurs niveaux** : tests unitaires et de composants (Jest, RNTL), tests de la base et des règles RLS en pgTAP, tests end-to-end (Maestro).
- **Intégration continue** (GitHub Actions) : à chaque pull request, lint, typecheck, tests, puis tests d'intégration sur une base Supabase créée et jetée par la CI.
- **Déploiement continu** : à chaque merge, migrations, secrets et Edge Functions sont déployés automatiquement, puis un smoke test vérifie que le service répond.
- **Migrations versionnées** : le schéma ne change jamais à la main.
- **Aucun secret dans le code** : variables d'environnement, secrets GitHub et Supabase Vault.
- **Développement par tickets** (board Notion) et **agents IA encadrés** : je pilote le développement avec Claude Code, à partir de règles d'architecture et de skills que j'ai rédigées.

**En chiffres :** 64 migrations SQL, plus de 2 000 assertions pgTAP sur la base, plus de 1 000 tests Jest côté mobile et plus de 200 tests Deno sur les Edge Functions.

---

## Extraits de code

Des fichiers réels, copiés depuis les dépôts privés. Seuls les renvois aux tickets internes ont été retirés des commentaires.

### Backend (Supabase, Deno, SQL)

| Fichier | Ce qu'il montre |
| --- | --- |
| [`matching_remplacants.sql`](extraits/backend/matching_remplacants.sql) | Le matching mission ↔ remplaçants : distance PostGIS, métier, diplôme, créneaux et jours, avec une requête écrite pour garder l'index géographique. |
| [`applications.sql`](extraits/backend/applications.sql) | Une migration : table, contraintes d'unicité, index partiel et règles RLS. Les écritures passent uniquement par des fonctions contrôlées. |
| [`profiles.test.sql`](extraits/backend/profiles.test.sql) | Tests pgTAP de la sécurité : un utilisateur ne lit ni ne modifie le profil d'un autre et ne peut pas changer son propre rôle. |
| [`geocode.ts`](extraits/backend/geocode.ts) | Une Edge Function complète : authentification, validation de l'entrée, appel au service. |
| [`createHandler.ts`](extraits/backend/createHandler.ts) | Le socle commun des Edge Functions : CORS et gestion centralisée des erreurs. |
| [`requireUser.ts`](extraits/backend/requireUser.ts) | Vérification du jeton : une panne du service d'authentification n'est pas confondue avec une session absente. |
| [`geocodingService.ts`](extraits/backend/geocodingService.ts) · [`test`](extraits/backend/geocodingService.test.ts) | Un service découplé du fournisseur d'adresses, testé avec des doublures, y compris en cas de panne. |
| [`ci.yml`](extraits/backend/ci.yml) | La CI : lint, typecheck, tests, puis tests pgTAP sur une base jetable et contrôle que les types générés sont à jour. |

### Application mobile (Expo, React Native)

| Fichier | Ce qu'il montre |
| --- | --- |
| [`supabase.ts`](extraits/mobile/supabase.ts) | Le client Supabase : session chiffrée dans le trousseau du téléphone, flux PKCE pour la connexion Google. |
| [`useApplyToMission.ts`](extraits/mobile/useApplyToMission.ts) | Une mutation TanStack Query : protection contre le double appui et mise à jour des listes après la candidature. |
| [`missionSchema.ts`](extraits/mobile/missionSchema.ts) | Le formulaire de publication d'une mission validé avec Zod, avec les mêmes règles que le serveur. |
| [`urgency.ts`](extraits/mobile/urgency.ts) · [`test`](extraits/mobile/urgency.test.ts) | Une règle métier pure (mission urgente sous 24 h) et ses tests sur les cas limites. |
| [`MissionCard.tsx`](extraits/mobile/MissionCard.tsx) | Un composant de l'interface : NativeWind, design system et accessibilité. |
