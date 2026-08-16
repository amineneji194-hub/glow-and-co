# PRD — Glow & Co Booking

Application de réservation et de gestion pour **Glow & Co**, studio hair, make-up,
nails & spa à Hammam-Lif (Tunisie).

- **Type de produit :** application dédiée mono-salon (pas de multi-tenant en v1)
- **Stack :** Next.js 16 (App Router) + Supabase + TypeScript + Tailwind + shadcn/ui
- **Langue :** français uniquement, mais **tout le texte passe par i18n dès le jour 1**
- **Périmètre v1 :** moteur de réservation + agenda + fiches clientes + caisse
- **Notifications v1 :** WhatsApp (avec repli `wa.me`, voir 00-RESEARCH.md §3)

---

## 1. Objectifs

Par ordre de priorité. Si un arbitrage se présente pendant le build, on tranche dans cet
ordre.

1. **Ne plus jamais perdre une demande de rendez-vous.** L'audience (36 K FB / 8 K IG)
   envoie des DM qui se perdent. Un lien de réservation en bio doit absorber ce flux.
2. **Une seule source de vérité pour l'agenda.** Réservations en ligne, appels et
   walk-ins arrivent dans le même calendrier. L'agenda papier disparaît.
3. **Ne jamais double-booker.** Ni une praticienne, ni une salle. Garanti au niveau base
   de données, pas seulement au niveau applicatif.
4. **Réduire les no-shows** via confirmation + rappel WhatsApp automatiques.
5. **Se souvenir de chaque cliente.** Historique, formule de couleur, allergies, photos,
   date du prochain retouche microblading.
6. **Savoir ce que fait le salon.** CA du jour, par service, par praticienne, panier
   moyen, taux de remplissage.

### Non-objectifs v1 (explicitement hors périmètre)

- Multi-salon / multi-tenant
- Paiement en ligne, acomptes en ligne (Konnect/Flouci) → phase 5
- Application mobile native
- Marketplace / annuaire public
- Gestion de paie
- Arabe / RTL (la structure i18n le permet, la traduction viendra plus tard)

---

## 2. Utilisateurs et rôles

| Rôle               | Qui                       | Ce qu'il peut faire                                                                                                           |
| ------------------ | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `client` (anonyme) | Les clientes de Glow & Co | Réserver depuis le site public sans créer de compte. Consulter/annuler via un lien magique reçu par WhatsApp.                 |
| `staff`            | Une praticienne           | Voir **son** agenda, voir les fiches des clientes qu'elle traite, encaisser un ticket, marquer arrivée/no-show.               |
| `manager`          | Réception                 | Tout l'agenda, création/modification/annulation de tout RDV, fiches clientes complètes, caisse, ouverture/clôture de journée. |
| `owner`            | Safa                      | Tout, plus : réglages du salon, services et tarifs, équipe, ressources, commissions, rapports financiers, export.             |

**Décision :** pas de compte obligatoire pour réserver. Une cliente tunisienne
n'ouvrira pas un compte pour prendre un RDV coiffure. Identification par **numéro de
téléphone**, qui est aussi la clé WhatsApp. Le numéro est la clé naturelle du client.

---

## 3. Modèle métier — le cœur du problème

Glow & Co n'est pas un simple salon de coiffure. Le catalogue observé impose quatre
complications que le moteur doit gérer nativement. C'est ici que le projet se gagne ou
se perd.

### 3.1 Ressource physique en plus de la praticienne

Un soin du visage occupe **une cabine**. Une manucure occupe **une table**. Un hammam
occupe **la salle hammam**. Deux prestations peuvent être compatibles côté personnel et
impossibles côté local.

→ Une prestation déclare un `required_resource_type`. Le moteur ne propose un créneau
que si **une praticienne habilitée ET une ressource du bon type** sont libres.

### 3.2 Temps de pause (processing gap)

Une coloration ou une protéine : la praticienne applique (30 min), **le produit pose
(45 min pendant lesquelles la praticienne est libre)**, puis rinçage et brushing
(40 min). Sur un agenda naïf, la praticienne est bloquée 115 min. En réalité elle peut
prendre une autre cliente pendant la pose. C'est du chiffre d'affaires directement
perdu si on modélise mal.

→ Une prestation peut définir `gap_start_minutes` et `gap_duration_minutes`. Le RDV
génère alors **deux segments d'occupation staff** au lieu d'un, avec un trou au milieu.
La **ressource**, elle, peut rester occupée pendant la pose (la cliente reste assise).
Donc : occupation staff ≠ occupation ressource. Deux calculs distincts.

### 3.3 Forfaits multi-prestations (le mariage)

« Hammam Spa Aroussa » et les forfaits mariée enchaînent hammam → soin visage →
coiffure → maquillage, potentiellement avec des praticiennes différentes, sur une
demi-journée, parfois pour plusieurs personnes (la mariée + ses amies).

→ Un `package` est une liste ordonnée de prestations. Réserver un forfait crée **un
rendez-vous parent avec N segments enchaînés**, chacun avec sa praticienne et sa
ressource. Le moteur doit trouver une combinaison où _toute la chaîne_ tient.

### 3.4 Prestations à suivi

Le microblading impose une **retouche 4 à 6 semaines plus tard**. Une couleur se
rafraîchit toutes les 6 à 8 semaines.

→ Une prestation peut porter `followup_after_days`. À la clôture du RDV, l'app propose
de programmer la retouche et, si la cliente ne prend pas tout de suite, crée un
**rappel** qui déclenchera un message WhatsApp au bon moment.

---

## 4. Fonctionnalités v1

### 4.1 Site public de réservation

Une page, à sa marque, dont l'URL vit dans la bio Instagram et Facebook.

- **Vitrine** : présentation, photos réelles, adresse + carte, horaires, téléphone,
  liens sociaux
- **Catalogue** : prestations groupées par catégorie (Cheveux, Make-up, Ongles, Soin du
  visage, Microblading, Hammam & Spa, Forfaits), avec durée et prix
- **Tunnel de réservation** en 4 étapes :
  1. Choix de la ou des prestations (panier multi-prestations autorisé)
  2. Choix de la praticienne — ou **« peu importe »** (option par défaut, elle ouvre
     beaucoup plus de créneaux)
  3. Choix du créneau — calendrier des jours disponibles, puis créneaux du jour
  4. Coordonnées : prénom, nom, téléphone, note libre. Rien d'autre.
- **Confirmation** : récapitulatif + message WhatsApp automatique + ajout au calendrier
  (fichier .ics)
- **Auto-gestion** : lien unique dans le message WhatsApp permettant de voir, déplacer
  ou annuler son RDV (dans la limite de la règle d'annulation)
- **Liste d'attente** : si aucun créneau ne convient, la cliente laisse son numéro et
  ses disponibilités ; elle est prévenue si une place se libère
- **Mobile-first, non négociable.** Le trafic vient d'Instagram, donc à 95 % du
  téléphone. Le tunnel doit tenir sans zoom ni scroll horizontal, et charger vite sur
  une connexion 3G.

### 4.2 Agenda (back-office)

- Vues **Jour** (colonnes = praticiennes), **Semaine**, **Liste**
- Création rapide d'un RDV : appui long sur un créneau vide
- **Glisser-déposer** pour déplacer un RDV, redimensionnement pour changer la durée,
  avec revalidation des conflits côté serveur
- Codes couleur par statut : `pending` · `confirmed` · `arrived` · `in_progress` ·
  `completed` · `no_show` · `cancelled`
- Affichage du temps de pause en hachuré (créneau réutilisable, cf. §3.2)
- Blocage manuel de créneaux (pause déjeuner, formation, absence)
- Vue **Ressources** : occupation des cabines / salle hammam
- **Temps réel** : si la réception ouvre un RDV en même temps qu'une réservation en
  ligne arrive, le calendrier se met à jour sans rechargement (Supabase Realtime)
- Recherche instantanée par nom ou numéro de téléphone

### 4.3 Fiches clientes (CRM)

- Recherche par téléphone / nom
- Fiche : coordonnées, date de naissance (→ message d'anniversaire plus tard), source
  d'acquisition (Instagram, Facebook, bouche-à-oreille, passage)
- **Historique complet** des RDV et des tickets
- **Notes techniques** : formule de couleur, temps de pose, type de cheveux, allergies,
  produits utilisés — c'est le champ qui rend l'app irremplaçable
- **Photos avant/après** (Supabase Storage), avec consentement explicite pour la
  publication sur les réseaux
- Compteurs : nombre de visites, total dépensé, panier moyen, dernière visite
- Indicateur de fiabilité : nombre de no-shows et d'annulations tardives
- Fusion de doublons (le même numéro saisi deux fois arrive toujours)

### 4.4 Caisse (POS)

- Ouverture d'un ticket depuis un RDV terminé, ou ticket libre pour un walk-in
- Lignes de ticket : prestations + produits revendus
- Remises en montant ou en pourcentage, avec motif
- Paiements : **espèces**, carte, virement, **paiement partiel / mixte**
- Le ticket enregistre **quelle praticienne a réalisé quelle ligne** → base des
  commissions
- **Ouverture et clôture de caisse** : fond de caisse, comptage en fin de journée,
  écart constaté
- Rapport de fin de journée (Z) : CA, ventilation par mode de paiement, par service,
  par praticienne
- Ticket imprimable / partageable en PDF

### 4.5 Services, équipe, ressources (réglages)

- CRUD prestations : nom, catégorie, durée, tampon avant/après, prix, temps de pause,
  type de ressource requis, réservable en ligne oui/non, retouche après N jours
- CRUD forfaits : suite ordonnée de prestations, prix global
- CRUD équipe : nom, photo, prestations habilitées, taux de commission
- **Horaires par praticienne** (récurrence hebdomadaire) + congés / absences ponctuels
- CRUD ressources : cabine, table manucure, bac, salle hammam, avec capacité
- Réglages salon : horaires d'ouverture, jours fériés, délai minimum de réservation
  (ex. 2 h), horizon maximum (ex. 60 jours), politique d'annulation, textes des messages

### 4.6 Notifications WhatsApp

| Événement                       | Message                           | Timing                      |
| ------------------------------- | --------------------------------- | --------------------------- |
| Réservation confirmée           | Récap + adresse + lien de gestion | Immédiat                    |
| Rappel                          | Rappel du RDV + lien de gestion   | J-1 à 18h **[À CONFIRMER]** |
| RDV déplacé                     | Nouveau créneau                   | Immédiat                    |
| Annulation                      | Confirmation d'annulation         | Immédiat                    |
| Place libérée (liste d'attente) | Proposition de créneau            | Immédiat                    |
| Rappel de retouche              | Invitation à reprendre RDV        | J-`followup_after_days`     |

Toutes les notifications passent par une file de messages en base (`notifications`) avec
statut, tentatives et erreur — jamais un `fetch` en direct depuis le code métier.
Voir 00-RESEARCH.md §3 pour l'abstraction `NotificationChannel` et le repli `wa.me`.

### 4.7 Tableau de bord

- Aujourd'hui : RDV du jour, arrivées, CA réalisé, CA prévisionnel
- Taux de remplissage par praticienne
- CA par période, par service, par praticienne
- Nouvelles clientes vs fidèles
- Taux de no-show
- Top prestations
- Export CSV

---

## 5. Règles métier (à implémenter telles quelles)

1. Une réservation en ligne est **`confirmed` immédiatement** si le créneau est libre.
   Pas de validation manuelle : ça recrée le problème des DM.
   **Exception :** les forfaits mariée et tout service marqué `requires_approval`
   passent en `pending` et attendent la validation du salon.
2. Délai minimum de réservation en ligne : **2 h** avant le créneau (paramétrable).
3. Horizon de réservation : **60 jours** (paramétrable).
4. Annulation en ligne possible jusqu'à **24 h** avant (paramétrable). Au-delà, la
   cliente est renvoyée vers le téléphone.
5. Une cliente ne peut pas avoir **deux RDV actifs sur le même créneau**.
6. Deux niveaux distincts de gestion des mauvais payeurs, à ne pas confondre :
   - **`no_show_count >= no_show_threshold`** (défaut 2) → **automatique et réversible**.
     La cliente est signalée dans le back-office et sa réservation en ligne passe en
     `pending` au lieu de `confirmed`. C'est un **filtre doux**, pas une porte fermée : le
     salon valide manuellement, et le compteur redescend si la cliente honore ses RDV.
   - **`is_blocked = true`** → **manuel, owner seul, journalisé dans `audit_log`**. La
     réservation en ligne est **refusée** avec un message invitant à appeler. La réception
     peut toujours créer le RDV depuis l'agenda.
7. Un RDV non marqué `arrived` **30 min après l'heure de début** est proposé au passage
   en `no_show` (suggestion, jamais automatique).
8. Le double-booking est **impossible au niveau de la base** (contrainte d'exclusion
   Postgres), pas seulement contrôlé dans l'application.
9. Toutes les dates sont stockées en **UTC** (`timestamptz`) et affichées en
   `Africa/Tunis`. Aucun `Date` naïf nulle part.
10. Les montants sont en **millimes** (entiers). Le dinar tunisien a 3 décimales — un
    `float` sur des prix TND produit des erreurs d'arrondi visibles en caisse.
11. Rien n'est jamais supprimé : les RDV et tickets sont annulés ou archivés
    (`deleted_at`), jamais effacés.

---

## 6. Critères d'acceptation v1

Le produit est livrable quand :

- [ ] Une cliente réserve une coupe + brushing depuis son téléphone en moins de 60 s
- [ ] Elle reçoit une confirmation WhatsApp avec un lien fonctionnel d'annulation
- [ ] La réception voit le RDV apparaître dans l'agenda **sans recharger la page**
- [ ] Deux réservations simultanées sur le dernier créneau libre : une seule passe,
      l'autre reçoit une erreur claire (test de concurrence obligatoire)
- [ ] Une coloration avec temps de pose libère bien la praticienne pendant la pose, et
      un autre RDV peut être placé dans ce trou
- [ ] Un soin visage n'est pas proposé si la cabine est occupée, même si l'esthéticienne
      est libre
- [ ] Un forfait mariée réserve une chaîne cohérente de prestations
- [ ] La réception encaisse un ticket mixte (150 TND : 100 espèces + 50 carte)
- [ ] Le rapport Z de fin de journée est juste au millime près
- [ ] La fiche cliente affiche l'historique et les notes techniques
- [ ] Le rappel J-1 part automatiquement
- [ ] Aucun offset horaire codé en dur : tout passe par la base de fuseaux
      (`Africa/Tunis` est UTC+1 toute l'année, mais le code ne doit jamais le supposer)
