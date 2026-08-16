# CLAUDE.md — Glow & Co Booking

Contexte permanent pour Claude Code. Lis ce fichier au début de chaque session.

---

## Le projet

Application de réservation et de gestion pour **Glow & Co**, studio hair, make-up, nails
& spa à Boumhal Bel Air, Hammam-Lif (Ben Arous, Tunisie). Fondé par Safa Lazrag.
Ouvert 7j/7 de 10h à 19h. 36 000 abonnés Facebook, 8 100 sur Instagram.

Aujourd'hui, tous les rendez-vous passent par des DM Instagram, des commentaires
Facebook ou le téléphone, et atterrissent sur un agenda papier. Le salon n'a **pas** de
problème d'acquisition — il a un problème de conversion et de gestion. C'est ce que ce
produit résout.

**Application dédiée mono-salon.** Pas de multi-tenant, pas de marketplace.

## Documents de référence

| Fichier                | Contenu                                                                         |
| ---------------------- | ------------------------------------------------------------------------------- |
| `docs/00-RESEARCH.md`  | Le client, le marché tunisien, les contraintes WhatsApp, les questions ouvertes |
| `docs/PRD.md`          | Fonctionnalités, rôles, règles métier, critères d'acceptation                   |
| `docs/SCHEMA.md`       | **Schéma de base normatif.** Le code suit le schéma.                            |
| `docs/ARCHITECTURE.md` | Stack, structure, moteur de disponibilité, notifications, sécurité              |
| `docs/ROADMAP.md`      | Les 8 phases et leurs critères de sortie                                        |

En cas de contradiction entre ces documents et du code existant, **les documents font
foi** — ou signale-moi la contradiction avant de trancher tout seul.

## Stack

Next.js 16 (App Router, React 19, TypeScript strict) · Supabase (Postgres, Auth, RLS,
Realtime, Storage) · Tailwind + shadcn/ui · react-hook-form + Zod · date-fns-tz ·
TanStack Query · next-intl (locale `fr` uniquement) · Vitest + Playwright · Vercel.

---

## Règles absolues

Ces sept règles ne se discutent pas. Si une demande semble en contredire une, arrête-toi
et demande.

1. **Argent = millimes entiers.** Le dinar tunisien a 3 décimales. `19.900 TND` se
   stocke `19900`. Jamais de `float` sur un montant. Formatage à l'affichage uniquement,
   via `lib/money.ts`.
2. **Dates = `timestamptz` en UTC**, affichage en `Africa/Tunis`. Aucun `new Date()` nu
   dans de la logique métier — tout passe par `lib/time.ts`. `Africa/Tunis` est UTC+1
   toute l'année (pas d'heure d'été depuis 2009), mais **ne jamais coder `+01:00` en
   dur** : toujours passer par la base de fuseaux.
3. **Le double-booking est empêché par la base**, via la contrainte d'exclusion GiST sur
   `occupancy_blocks`. Ne jamais s'en remettre à une vérification applicative seule.
   Corollaire : **le moteur de disponibilité n'existe qu'une fois, en RPC Postgres.**
   `lib/availability/` fait de la présentation, pas de la règle métier, et les tests du
   moteur sont des tests d'intégration contre un Supabase local.
4. **Zéro chaîne en dur dans l'UI.** Tout passe par `next-intl`, même en français seul.
5. **RLS activée sur toutes les tables.** Le site public ne lit aucune table
   directement : uniquement les RPC `get_availability()` et `create_booking()`.
6. **Aucun appel réseau direct vers WhatsApp** depuis le code métier. Tout passe par la
   file `notifications` et l'interface `NotificationChannel`.
7. **Suppression logique uniquement.** `deleted_at`, jamais de `DELETE` sur un RDV, un
   ticket ou une cliente.

---

## Le domaine — les quatre pièges

Glow & Co n'est pas un simple salon de coiffure. Quatre spécificités cassent les modèles
de réservation naïfs. Elles sont détaillées dans `docs/PRD.md` §3 ; en résumé :

1. **Ressource physique.** Un soin visage occupe une cabine, une manucure une table, un
   hammam la salle. Praticienne libre ≠ créneau disponible.
2. **Temps de pause.** Une coloration : 30 min d'application, 45 min de pose **pendant
   lesquelles la praticienne est libre**, 40 min de finition. Un RDV génère donc deux
   blocs d'occupation staff avec un trou au milieu, mais un seul bloc ressource continu.
   Mal modéliser ça, c'est jeter du chiffre d'affaires.
3. **Forfaits mariée.** Hammam → soin → coiffure → maquillage, plusieurs praticiennes,
   une demi-journée. Le moteur doit valider toute la chaîne ou rien.
4. **Prestations à suivi.** Le microblading impose une retouche à 4-6 semaines. La
   couleur se rafraîchit toutes les 6-8 semaines.

---

## Méthode de travail

- **Une phase à la fois**, dans l'ordre de `docs/ROADMAP.md`. Ne pas anticiper sur une
  phase ultérieure.
- **Un commit par unité de travail cohérente**, message en anglais, format conventionnel
  (`feat:`, `fix:`, `refactor:`, `test:`).
- **Tests avant l'UI** pour tout ce qui touche au moteur de disponibilité, à l'argent ou
  aux dates.
- **Ne jamais marquer une phase terminée** si un test échoue ou si un critère de sortie
  n'est pas rempli.
- **Migrations Supabase**, jamais de modification manuelle du schéma. Une migration
  nommée par changement.
- Après toute modification de schéma : régénérer `src/types/database.ts`.
- **Poser une question plutôt que deviner** sur une règle métier. Les points marqués
  **[À CONFIRMER]** dans les documents attendent une réponse de Safa — ne pas inventer
  de valeur définitive, mettre une valeur par défaut paramétrable et le signaler.

## Commandes

```bash
pnpm dev
pnpm build
pnpm lint
pnpm typecheck
pnpm test              # Vitest
pnpm test:e2e          # Playwright

supabase start
supabase db reset      # rejoue migrations + seed
supabase migration new <nom>
supabase gen types typescript --local > src/types/database.ts
```

## Ton et langue

- **Interface : français.** Naturel, chaleureux, tel qu'on s'adresse à une cliente en
  Tunisie. Le vouvoiement.
- **Code, commentaires, commits, noms de variables : anglais.**
- **Messages d'erreur destinés aux clientes : français**, explicites, jamais techniques.
  « Ce créneau vient d'être réservé, en voici d'autres » — pas « SLOT_TAKEN ».

## Ce qui compte le plus

L'agenda du back-office et le tunnel de réservation mobile sont les deux écrans que les
gens utiliseront tous les jours. Ils méritent plus de soin que tout le reste. Le tunnel
tourne sur un téléphone, en 3G, depuis un lien Instagram — s'il est lent ou confus, la
cliente retourne au DM et le projet n'aura servi à rien.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
