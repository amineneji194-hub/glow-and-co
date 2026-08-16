# Roadmap — Glow & Co Booking

Huit phases. Chacune se termine par un livrable testable. **Ne pas passer à la phase
suivante tant que les critères de sortie ne sont pas verts.**

L'ordre n'est pas négociable sur un point : le **moteur de disponibilité (phase 2) vient
avant toute interface**. C'est la partie où les bugs coûtent le plus cher et où ils sont
le plus difficiles à rattraper une fois que du code d'UI s'est appuyé dessus.

---

## Phase 0 — Fondations

**Objectif :** un squelette qui tourne, avec les bons garde-fous.
**Gestionnaire de paquets : `pnpm`.**

La phase se coupe en deux : **0a** est entièrement autonome et locale ; **0b** dépend
d'accès externes (comptes Supabase, dépôt distant, Vercel) et prend la forme d'une
checklist à remettre au propriétaire du projet.

### Phase 0a — autonome, local

- `git init` + déplacement des documents de plan dans `docs/`, `.gitignore`, `.editorconfig`
- `create-next-app` — Next.js 16, TypeScript strict, App Router
- Tailwind + shadcn/ui, thème aux couleurs Glow & Co (vert sauge / crème / doré)
- ESLint + Prettier + Husky (pre-commit : lint + typecheck)
- Vitest et Playwright configurés
- `next-intl` avec la seule locale `fr`, fichier `messages/fr.json`
- `lib/money.ts`, `lib/time.ts`, `lib/phone.ts` **avec leurs tests unitaires**
- `supabase init` (projet **local**), `supabase/migrations/` en place, `.env.example`
- Workflow GitHub Actions (lint, typecheck, test) **écrit, pas exécuté**

**Sortie 0a :** `pnpm dev` démarre, `pnpm test` vert, `pnpm typecheck` vert,
`supabase start` OK.

### Phase 0b — nécessite les accès du propriétaire (checklist)

- Créer le projet Supabase, `supabase link`
- Créer le dépôt distant + `push`
- Connecter Vercel + variables d'environnement
- Vérifier que la CI passe au vert

**Sortie 0b :** page d'accueil déployée, CI verte.

> ⚠️ **Ne jamais cocher un critère de 0b soi-même.** Ces critères dépendent d'accès et de
> comptes que seul le propriétaire du projet possède ; ils se valident avec lui, pas en
> autonomie.

> Écrire `money.ts`, `phone.ts` et `time.ts` en premier n'est pas de la sur-ingénierie :
> ce sont les trois endroits où les bugs silencieux s'installent (arrondis TND, doublons
> de clientes, décalages horaires) et où ils sont les plus pénibles à débusquer plus tard.

---

## Phase 1 — Schéma et données

**Objectif :** la base est complète, contrainte et remplie.

- Migrations reprenant **intégralement** SCHEMA.md
- `pgcrypto` et `btree_gist` activées
- **`occupancy_blocks` avec sa contrainte d'exclusion** — la pièce maîtresse
- Tous les triggers : synchronisation des bornes, génération d'occupation, bascule
  d'occupation à l'annulation, journal de statut, compteurs clientes
- `normalize_tn_phone()` + trigger sur `clients`
- Politiques RLS sur toutes les tables
- `seed.sql` : catégories, prestations, ressources, 3 praticiennes, horaires
- Types TypeScript générés (`supabase gen types typescript`)

**Sortie :** un test d'intégration prouve que deux `INSERT` chevauchants sur la même
praticienne échouent avec `23P01`. Sans ça, la phase n'est pas finie.

---

## Phase 2 — Moteur de disponibilité ⭐

**Objectif :** la brique la plus importante du produit, écrite et prouvée.

- RPC `get_availability(service_ids[], staff_id, date_from, date_to)`
- RPC `create_booking(...)` transactionnelle, avec la gestion de `23P01`
- `lib/availability/` : **présentation uniquement, aucune réimplémentation** du moteur
  (typage, regroupement par jour, formatage, découpage matin/après-midi/soir)
- **Les 12 cas limites de ARCHITECTURE.md §4.3, un test d'INTÉGRATION chacun** contre un
  Supabase local (donc contre le vrai RPC)
- **Test de parité `normalize_tn_phone()` SQL ↔ `lib/phone.ts`** : mêmes cas, mêmes
  résultats
- Test de concurrence : 10 requêtes simultanées sur le dernier créneau → 1 succès,
  9 `SLOT_TAKEN`
- Test de performance : 14 jours × 3 praticiennes < 300 ms

**Sortie :** aucune interface, mais une suite de tests qui couvre le temps de pause, les
ressources, les forfaits, les fuseaux horaires et la concurrence.

> **Note vérifiée :** le schéma de SCHEMA.md §1 a été exécuté sur PostgreSQL 16 et les
> comportements attendus sont confirmés — la contrainte d'exclusion rejette bien les
> chevauchements avec `23P01`, les intervalles `[)` dos à dos passent, le trou du temps
> de pause est réservable, et `active = false` libère le créneau. Le mécanisme est sain,
> il reste à l'automatiser par triggers.

---

## Phase 3 — Agenda back-office

**Objectif :** remplacer l'agenda papier.

- Authentification Supabase, garde de route, rôles
- Vue **Jour** : colonnes par praticienne, grille 15 min
- Vue **Semaine** et vue **Liste**
- Création / modification / annulation d'un RDV depuis l'agenda
- **Glisser-déposer et redimensionnement**, avec revalidation serveur et retour arrière
  visuel en cas de refus
- Affichage hachuré des temps de pause (créneau réutilisable)
- Bascules de statut : arrivée, en cours, terminé, absente
- Blocage manuel de créneaux
- Vue **Ressources**
- **Temps réel** via Supabase Realtime
- Recherche instantanée nom / téléphone

**Sortie :** la réception peut tenir une journée complète sans papier.

---

## Phase 4 — Site public et réservation en ligne

**Objectif :** le lien qui va dans la bio Instagram.

- Vitrine : présentation, photos, adresse + carte, horaires, réseaux, téléphone cliquable
- Catalogue par catégorie, durées et tarifs
- Tunnel en 4 étapes (prestations → praticienne ou « peu importe » → créneau → coordonnées)
- Page de confirmation + fichier `.ics`
- Page d'auto-gestion `/rdv/[token]` : voir, déplacer, annuler
- Liste d'attente
- Limitation de débit + honeypot
- SEO local, Open Graph soigné (le lien sera partagé en story)
- **Audit mobile réel sur 3G**

**Sortie :** une réservation complète depuis un téléphone en moins de 60 s, qui apparaît
dans l'agenda sans rechargement.

---

## Phase 5 — Notifications WhatsApp

**Objectif :** moins de no-shows, zéro relance manuelle.

- Table `notifications` + gestion des templates
- Interface `NotificationChannel`
- **`WhatsAppLinkProvider` d'abord** (repli `wa.me`, file « Messages à envoyer » dans le
  back-office) — c'est ce qui rend le produit utilisable immédiatement
- `WhatsAppCloudProvider` derrière `WHATSAPP_ENABLED`
- `pg_cron` + Edge Function `dispatch-notifications`, `FOR UPDATE SKIP LOCKED`
- Messages : confirmation, rappel J-1, déplacement, annulation, place libérée, retouche
- Journal des envois consultable

**Sortie :** un RDV créé aujourd'hui déclenche un rappel automatique la veille — ou, en
mode repli, un message prêt à envoyer en un clic.

---

## Phase 6 — Fiches clientes

**Objectif :** la mémoire du salon.

- Liste, recherche, filtres
- Fiche complète : coordonnées, historique RDV, historique tickets, compteurs
- **Notes techniques** (formule de couleur, temps de pose, type de cheveu) et allergies
- Photos avant/après (bucket privé, URL signées, consentement explicite)
- Indicateur no-show / annulations tardives
- Fusion de doublons
- Import CSV pour reprendre le carnet existant

**Sortie :** la réception retrouve la formule de couleur d'une cliente en 5 secondes.

---

## Phase 7 — Caisse

**Objectif :** savoir ce que gagne le salon.

- Ouverture / clôture de caisse, fond de caisse, comptage, écart
- Ticket depuis un RDV terminé ou ticket libre
- Lignes prestations + produits, remises avec motif
- Paiements multiples et mixtes (espèces / carte / virement)
- Commissions calculées et **figées** à la vente
- Rapport Z de fin de journée
- Ticket PDF partageable
- Produits + mouvements de stock + alerte stock bas

**Sortie :** le rapport Z est juste au millime près sur une journée test complète.

---

## Phase 8 — Rapports et finitions

**Objectif :** de quoi piloter, et un produit qui tient la route.

- Tableau de bord : jour, CA réalisé et prévisionnel, arrivées
- CA par période / service / praticienne, panier moyen
- Taux de remplissage, taux de no-show
- Nouvelles clientes vs fidèles
- Exports CSV
- Collecte d'avis après RDV (adresse le déficit d'avis publics constaté)
- Sauvegarde hebdomadaire automatique
- Journal d'audit consultable
- **Formation de l'équipe** + guide d'utilisation en français
- Reprise des données existantes

**Sortie :** Safa ouvre son tableau de bord le matin et sait où en est son salon.

---

## Après la v1 — dans l'ordre de valeur

1. **Acompte en ligne** (Konnect ou Flouci) pour les forfaits mariée — c'est là que les
   annulations coûtent le plus cher
2. **Arabe + RTL** — l'ossature i18n est déjà en place
3. **Programme de fidélité** (points, carte de la 10ᵉ prestation offerte)
4. **Campagnes WhatsApp marketing** (promos, anniversaires) — attention, catégorie
   `marketing`, donc facturée
5. **Application mobile équipe** (PWA suffit probablement)
6. **Généralisation multi-salon** — si l'app fait ses preuves chez Glow & Co, c'est le
   moment de la revendre. Le schéma actuel demande alors une colonne `salon_id` et un
   passage en RLS multi-tenant : à anticiper mentalement, **pas** à coder maintenant.

---

## Risques

| Risque                                          | Impact    | Réponse                                                                    |
| ----------------------------------------------- | --------- | -------------------------------------------------------------------------- |
| Validation WhatsApp Business longue ou refusée  | Élevé     | Repli `wa.me` codé dès la phase 5 — le produit ne dépend pas de Meta       |
| Grille tarifaire et durées réelles inconnues    | Moyen     | Seed provisoire, écran de réglages complet dès la phase 1                  |
| L'équipe continue d'utiliser le papier          | **Élevé** | Formation, saisie ultra-rapide, et migration franche : on retire le carnet |
| Sur-modélisation du moteur (forfaits, capacité) | Moyen     | Glouton plutôt qu'exhaustif, capacité gérée par ressources filles          |
| Clientes qui réservent puis ne viennent pas     | Moyen     | Rappels, compteur no-show, passage en validation manuelle au-delà du seuil |
| Doublons de fiches clientes                     | Moyen     | Normalisation E.164 obligatoire + outil de fusion                          |
