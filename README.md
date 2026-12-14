# Yumaneo

**Application mobile de recrutement et de signature de contrats pour le secteur médico-social.**

Les établissements du médico-social (foyers, MECS, structures d'accueil) peinent à recruter et cherchent en permanence des remplaçants. Yumaneo leur permet d'inviter leurs équipes, de gérer leurs remplaçants et de faire signer les contrats CDD et CDI directement depuis l'application. C'est l'établissement qui paie.

> Le code source est privé : ce dépôt présente le produit, son architecture et la façon dont il est construit. Je peux montrer le code en entretien.

Conçu et développé par **Evan Badri**, développeur web et éducateur en protection de l'enfance.

---

## Aperçu de l'application

Maquettes des écrans principaux, côté remplaçant puis côté établissement.

<p align="center">
  <img src="screenshots/accueil.png" alt="Accueil : missions près de chez soi" width="200">
  <img src="screenshots/carte.png" alt="Carte des missions" width="200">
  <img src="screenshots/mission.png" alt="Détail d'une mission" width="200">
  <img src="screenshots/signature.png" alt="Signature du CDD dans l'app" width="200">
</p>

<p align="center"><em>Accueil · Carte des missions · Détail d'une mission · Signature du CDD</em></p>

<p align="center">
  <img src="screenshots/suggestion-ia.png" alt="Côté établissement : l'IA suggère le meilleur profil" width="320">
</p>

<p align="center"><em>Côté établissement : l'IA classe les candidatures et explique son choix, l'établissement garde la décision.</em></p>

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
