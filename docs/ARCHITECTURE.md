# Architecture — Glow & Co Booking

---

## 1. Stack

| Couche                           | Choix                                                   | Pourquoi                                                                                                                                                  |
| -------------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework                        | **Next.js 16**, App Router, React 19, TypeScript strict | Server Components pour l'agenda (gros volume de données), Server Actions pour les mutations, une seule base de code pour le site public et le back-office |
| Base + Auth + Storage + Realtime | **Supabase**                                            | Postgres complet (on a besoin de `btree_gist`, des contraintes d'exclusion, des triggers), RLS, temps réel sur l'agenda, stockage des photos avant/après  |
| UI                               | **Tailwind CSS + shadcn/ui**                            | Rapide à styler à la marque Glow & Co, composants accessibles, pas de dette de design system                                                              |
| Formulaires                      | **react-hook-form + Zod**                               | Le même schéma Zod valide côté client et côté serveur                                                                                                     |
| Dates                            | **date-fns + date-fns-tz**, locale `fr`                 | Léger. `Africa/Tunis` explicite partout.                                                                                                                  |
| État serveur                     | **TanStack Query** (back-office uniquement)             | Cache et invalidations sur l'agenda                                                                                                                       |
| Calendrier                       | **Composant maison** au-dessus d'une grille CSS         | Les libs de calendrier gèrent mal le multi-ressource + temps de pause. Le composant maison est le bon investissement ici.                                 |
| Tâches planifiées                | **Supabase `pg_cron`** + Edge Function                  | Rappels J-1, relances de retouche, expiration de liste d'attente                                                                                          |
| Tests                            | **Vitest** (unitaire) + **Playwright** (E2E)            | Le moteur de disponibilité doit être couvert par des tests unitaires denses                                                                               |
| Hébergement                      | **Vercel** (app) + Supabase (données)                   | Déploiement trivial                                                                                                                                       |
| i18n                             | **next-intl**, une seule locale `fr` active             | Zéro chaîne en dur. Ajouter l'arabe plus tard = ajouter un fichier JSON.                                                                                  |

**Interdits explicites**

- Aucune chaîne de caractères visible en dur dans un composant → tout passe par
  `next-intl`, même si le français est la seule locale.
- Aucun `new Date()` naïf pour de la logique métier → toujours via les helpers
  `lib/time.ts` avec la timezone du salon.
- Aucun `float` pour un montant → millimes entiers, formatage à l'affichage uniquement.
- Aucun appel direct à l'API WhatsApp depuis un composant ou une Server Action → passer
  par la file `notifications`.

---

## 2. Structure du projet

```
glow-and-co/
├── src/
│   ├── app/
│   │   ├── (public)/                  # site public — Server Components, SEO, rapide
│   │   │   ├── page.tsx               # accueil / vitrine
│   │   │   ├── prestations/page.tsx
│   │   │   ├── reserver/              # tunnel de réservation
│   │   │   │   ├── page.tsx
│   │   │   │   └── confirmation/[token]/page.tsx
│   │   │   └── rdv/[token]/page.tsx   # auto-gestion : voir / déplacer / annuler
│   │   ├── (admin)/
│   │   │   ├── layout.tsx             # garde d'authentification + navigation
│   │   │   ├── agenda/page.tsx
│   │   │   ├── clientes/
│   │   │   ├── caisse/
│   │   │   ├── prestations/
│   │   │   ├── equipe/
│   │   │   ├── rapports/
│   │   │   └── reglages/
│   │   ├── api/
│   │   │   ├── cron/reminders/route.ts
│   │   │   └── webhooks/whatsapp/route.ts
│   │   └── login/page.tsx
│   ├── components/
│   │   ├── ui/                        # shadcn
│   │   ├── booking/                   # tunnel public
│   │   ├── calendar/                  # agenda back-office
│   │   └── pos/                       # caisse
│   ├── lib/
│   │   ├── supabase/{client,server,admin}.ts
│   │   ├── availability/              # ⭐ le moteur — cœur du produit
│   │   │   ├── engine.ts
│   │   │   ├── slots.ts
│   │   │   ├── occupancy.ts
│   │   │   └── engine.test.ts
│   │   ├── booking/                   # création, déplacement, annulation
│   │   ├── notifications/
│   │   │   ├── channel.ts             # interface NotificationChannel
│   │   │   ├── whatsapp-cloud.ts
│   │   │   ├── whatsapp-link.ts       # repli wa.me
│   │   │   └── queue.ts
│   │   ├── pos/
│   │   ├── money.ts                   # millimes ↔ affichage TND
│   │   ├── phone.ts                   # normalisation E.164 tunisienne
│   │   └── time.ts                    # tout ce qui touche aux fuseaux
│   ├── messages/fr.json               # i18n
│   └── types/database.ts              # généré par `supabase gen types`
├── supabase/
│   ├── migrations/
│   ├── functions/                     # Edge Functions
│   └── seed.sql
├── tests/e2e/
├── CLAUDE.md
└── docs/                              # ces documents de plan
```

---

## 3. Modèle d'exécution

| Besoin                                | Mécanisme                                                               |
| ------------------------------------- | ----------------------------------------------------------------------- |
| Affichage du catalogue, de la vitrine | Server Components + `revalidate` (données quasi statiques)              |
| Calcul des créneaux disponibles       | **RPC Postgres** `get_availability()` appelée depuis une Server Action  |
| Création d'une réservation publique   | **RPC Postgres** `create_booking()`, transactionnelle                   |
| Mutations back-office                 | Server Actions, validation Zod, `revalidatePath`                        |
| Mise à jour temps réel de l'agenda    | Supabase Realtime, abonnement sur `appointments` et `appointment_items` |
| Rappels planifiés                     | `pg_cron` toutes les 5 min → Edge Function `dispatch-notifications`     |

**Pourquoi le moteur de disponibilité vit dans Postgres et pas dans TypeScript.** Le
calcul lit énormément de lignes (occupations, horaires, congés) et la création doit être
transactionnelle avec la contrainte d'exclusion. Faire ça en TS impose des allers-retours
réseau et ouvre une fenêtre de course entre le calcul et l'écriture. En RPC, tout se joue
dans une transaction unique.

### Une seule implémentation, pas deux

- **RPC Postgres = source de vérité unique** : le calcul de disponibilité **et**
  l'écriture transactionnelle. Rien d'autre ne décide si un créneau est libre.
- **`lib/availability/` = présentation uniquement** : typage du retour du RPC,
  regroupement par jour, formatage, découpage matin / après-midi / soir. **Zéro règle de
  disponibilité.**
- **Nommons l'erreur qu'on refuse** : deux implémentations d'une même logique **divergent
  toujours**, et le jour où elles divergent, les tests se mettent à prouver le
  comportement de la **copie** — celle qui ne tourne jamais en production. On ne se met
  pas dans cette situation.
- **Les tests du moteur sont des tests d'INTÉGRATION** contre un vrai Postgres
  (`supabase start` + migrations + seed), jamais des tests unitaires sur une copie TS.
- **Même règle pour le téléphone** : `normalize_tn_phone()` (SQL) est la **source de
  vérité** — la dernière ligne de défense, y compris pour l'import CSV et l'écriture
  back-office. `lib/phone.ts` sert au **formatage et à la validation à la saisie**. Un
  **test de parité** fait passer la même liste de cas dans les deux (`29340101`,
  `+216 29 340 101`, `0029340101`, `29-340-101`…) et vérifie l'égalité des résultats.

---

## 4. Le moteur de disponibilité

C'est la pièce à écrire en premier, à tester le plus, et à ne pas bricoler.

### 4.1 `get_availability()`

**Entrée :** `service_ids[]`, `staff_id` (nullable = « peu importe »), `date_from`,
`date_to`.
**Sortie :** liste de `(starts_at, staff_id, resource_id)` réservables.

Algorithme, dans l'ordre :

1. **Fenêtre valide.** Écarter tout ce qui est avant `now() + min_lead_time_minutes` ou
   après `now() + max_advance_days`. Écarter les dates couvertes par `closures`.

2. **Durée totale.** Somme des durées des prestations demandées, tampons compris, plus
   les `delay_after_previous_minutes` si c'est un forfait. C'est la longueur de la
   chaîne à caser.

3. **Candidates.** Pour chaque prestation, les praticiennes listées dans
   `service_staff` (filtrées par `staff_id` si imposé), avec `is_active` et
   `bookable_online`. Si une prestation n'a aucune praticienne → aucune disponibilité,
   on s'arrête.

4. **Fenêtres de travail.** Pour chaque jour et chaque praticienne candidate :
   intersection de `opening_hours` du jour et de `staff_schedules` valides à cette date.
   Résultat : une liste d'intervalles travaillés.

5. **Soustraction des occupations.** Retirer de ces intervalles tous les
   `occupancy_blocks` actifs `kind='staff'` de cette praticienne. Il reste les trous
   réellement libres — **y compris les trous créés par les temps de pause des autres
   rendez-vous**, ce qui est exactement l'effet recherché.

6. **Balayage.** Parcourir les trous par pas de `slot_granularity_minutes` (15 min par
   défaut) et tester chaque instant de départ.

7. **Vérification par prestation.** Pour un instant de départ `t` :
   - la praticienne est-elle libre sur **tous** les sous-intervalles staff de la
     prestation (deux sous-intervalles si temps de pause) ?
   - si `required_resource_type_id` est défini : existe-t-il **au moins une ressource**
     de ce type libre sur l'intervalle ressource (durée totale si
     `resource_held_during_gap`, sinon hors pause) ? Si oui, retenir la première libre
     dans l'ordre `sort_order` — remplir les ressources dans un ordre stable évite la
     fragmentation.
   - la prestation tient-elle entièrement avant l'heure de fermeture ?

8. **Chaînage (forfaits).** Pour une chaîne de prestations, appliquer l'étape 7 en
   cascade : la prestation `n+1` démarre à `fin(n) + delay_after_previous_minutes`. Si
   un maillon échoue, l'instant `t` est rejeté en entier. **Ne pas** faire de recherche
   exhaustive sur toutes les combinaisons de praticiennes : prendre à chaque étape la
   première combinaison valide (glouton). C'est suffisant à l'échelle d'un salon et ça
   évite une explosion combinatoire.

9. **Sortie.** Dédupliquer par instant de départ. Si `staff_id` était `null`, exposer
   un seul créneau par instant et garder en interne la praticienne retenue — la cliente
   n'a pas à choisir, mais l'affectation doit être décidée au moment du clic.

**Contrainte de performance :** viser < 300 ms pour 14 jours × 3 praticiennes. Index
GiST sur `occupancy_blocks.during` (déjà prévu). Si ça dérape, matérialiser une table
`daily_availability` rafraîchie par trigger — **mais seulement si le besoin est mesuré**,
pas par anticipation.

### 4.2 `create_booking()`

Transactionnelle, `security definer`, seul chemin d'écriture pour la réservation
publique.

```
BEGIN
  1. Valider les entrées (services existent, bookable_online, téléphone normalisable)
  2. Vérifier les règles : délai minimum, horizon, salon ouvert
  3. Trouver ou créer la cliente par téléphone normalisé
  4. Refuser si la cliente a déjà un RDV actif chevauchant
  5. Recalculer la disponibilité pour ce créneau précis (ne JAMAIS faire confiance
     au staff_id / resource_id envoyés par le client)
  6. Créer appointments (status = 'pending' si requires_approval ou si
     clients.no_show_count >= no_show_threshold, sinon 'confirmed')
  7. Créer les appointment_items
  8. Les triggers génèrent les occupancy_blocks
     → si exclusion_violation (23P01) : ROLLBACK et renvoyer SLOT_TAKEN
  9. Mettre en file les notifications (confirmation, puis rappel à J-1)
 10. Renvoyer l'id du RDV et le manage_token
COMMIT
```

Codes d'erreur à renvoyer tels quels au front, chacun avec son message français dédié :
`SLOT_TAKEN` · `TOO_SOON` · `TOO_FAR` · `SALON_CLOSED` · `SERVICE_UNAVAILABLE` ·
`DUPLICATE_BOOKING` · `INVALID_PHONE`.

### 4.3 Les cas qui cassent les moteurs de réservation

À couvrir par un test d'**INTÉGRATION** chacun, dans
`tests/integration/availability.test.ts`, exécuté contre un Supabase local — donc contre
le **vrai RPC**, pas une copie :

1. Deux réservations concurrentes sur le dernier créneau → une seule passe
2. Temps de pause : la praticienne est réservable pendant la pose
3. Ressource occupée mais praticienne libre → **pas** de créneau proposé
4. Praticienne libre, aucune ressource du type requis libre → pas de créneau
5. Prestation qui déborde de l'heure de fermeture → rejetée
6. Chevauchement avec un congé → exclu
7. **Fuseau horaire.** Point vérifié : `Africa/Tunis` est **UTC+1 toute l'année** — la
   Tunisie a supprimé l'heure d'été en 2009. Le test ne sert donc pas à rattraper un
   changement d'heure existant, mais à garantir que **le code ne code jamais l'offset en
   dur** : toujours `+01:00` par la base de tz, jamais `+1` écrit à la main. Si la
   Tunisie rétablit l'heure d'été (ça s'est déjà vu), le système doit suivre sans
   modification de code. Un test avec une timezone à DST (`Europe/Paris`) sur les
   helpers de `lib/time.ts` prouve que la logique est correcte dans le cas général.
8. RDV annulé → le créneau redevient disponible immédiatement
9. Forfait dont seul le 3ᵉ maillon ne tient pas → l'instant entier est rejeté
10. Praticienne désactivée → ses créneaux futurs disparaissent, ses RDV existants restent
11. Tampons après prestation → le créneau suivant démarre après le tampon
12. Créneau à cheval sur minuit → géré (peu probable ici, mais le test protège)

---

## 5. Notifications

### Interface

```ts
export interface NotificationChannel {
  readonly id: "whatsapp_api" | "whatsapp_link" | "sms" | "email";
  send(msg: RenderedMessage): Promise<SendResult>;
}
```

Deux implémentations dès la v1 :

- **`WhatsAppCloudProvider`** — Meta Cloud API, templates `utility` approuvés.
  Actif si `WHATSAPP_ENABLED=true` et que les identifiants sont présents.
- **`WhatsAppLinkProvider`** — repli. Ne fait aucun appel réseau : construit un lien
  `https://wa.me/<phone>?text=<message encodé>` et met la notification en
  `manual_pending`. Le back-office affiche une file « Messages à envoyer » avec un
  bouton par message. La réception clique, WhatsApp Web s'ouvre pré-rempli, elle envoie,
  puis marque comme envoyé.

**Ce repli n'est pas un pis-aller, c'est la stratégie de lancement.** La validation d'un
compte WhatsApp Business (vérification Meta, second numéro, approbation des templates)
peut prendre des semaines. Le salon doit pouvoir utiliser l'app le premier jour. Le
passage à l'API officielle devient une variable d'environnement.

### Boucle d'envoi

`pg_cron` toutes les 5 min → Edge Function `dispatch-notifications` :

```
SELECT ... FROM notifications
WHERE status = 'queued' AND scheduled_for <= now()
ORDER BY scheduled_for LIMIT 50
FOR UPDATE SKIP LOCKED;
```

`FOR UPDATE SKIP LOCKED` évite les doubles envois si deux exécutions se chevauchent.
Réessai avec backoff exponentiel, `failed` après 3 tentatives, erreur conservée dans
`last_error`.

**Règle absolue :** ne jamais envoyer une notification liée à un RDV `cancelled`.
Vérifier le statut au moment de l'envoi, pas seulement à la mise en file — sinon la
cliente reçoit un rappel pour un rendez-vous annulé la veille.

---

## 6. Sécurité

- **RLS sur toutes les tables.** Le site public n'accède à rien directement : uniquement
  `get_availability()` et `create_booking()` en `security definer`.
- **Le `manage_token`** est un secret de 24 octets. La page `/rdv/[token]` n'affiche que
  ce RDV, jamais la fiche cliente complète. Le token expire à la fin du RDV.
- **Limitation de débit** sur `create_booking` : max 3 réservations par numéro et par
  heure, max 20 par IP et par heure. Un formulaire public sans limite se fait spammer.
- **Honeypot** dans le formulaire public plutôt qu'un CAPTCHA (moins de friction).
- **Photos clientes** dans un bucket Supabase **privé**, accès par URL signée courte.
  Le champ `photo_consent` est vérifié avant tout usage marketing.
- **Journalisation** des actions sensibles dans `audit_log`.
- Secrets uniquement en variables d'environnement. La `service_role` key n'apparaît
  jamais dans du code client.

---

## 7. Variables d'environnement

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

NEXT_PUBLIC_SITE_URL=

# WhatsApp — laisser vide au lancement, le repli wa.me prend le relais
WHATSAPP_ENABLED=false
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_BUSINESS_ACCOUNT_ID=
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_WEBHOOK_VERIFY_TOKEN=

SALON_TIMEZONE=Africa/Tunis
SALON_FALLBACK_PHONE=+21629340101

CRON_SECRET=
```

---

## 8. Identité visuelle

À reprendre du logo et des publications Glow & Co :

- **Palette** : vert sauge / eucalyptus (couleur dominante du logo), blanc cassé, doré
  discret en accent, gris anthracite pour le texte
- **Typographie** : une serif élégante pour les titres, une sans-serif très lisible pour
  le corps et surtout pour l'agenda (densité d'information)
- **Photos réelles** du salon et des réalisations, pas de banque d'images
- **Ton** : chaleureux et soigné, tutoiement évité, français de Tunisie naturel

Le back-office suit une logique inverse : dense, rapide, lisible à un mètre. La
réception l'utilise debout, entre deux clientes, souvent sur tablette.

---

## 9. Performance et résilience

- **Mobile d'abord** : le trafic vient d'Instagram. Budget < 150 Ko de JS sur le tunnel
  de réservation, images en `next/image` AVIF/WebP, chargement paresseux.
- **Le tunnel doit fonctionner sur une 3G tunisienne.** Tester avec throttling.
- **États de chargement optimistes** dans l'agenda : le déplacement d'un RDV s'affiche
  immédiatement et se rétracte proprement si le serveur refuse.
- **Mode dégradé** : si Supabase Realtime tombe, l'agenda repasse en interrogation
  périodique toutes les 30 s.
- **Sauvegardes** : rétention Supabase activée + export CSV hebdomadaire des clientes et
  des tickets (une exigence de tranquillité pour Safa, et une preuve de sérieux).
