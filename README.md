# Glow & Co Booking — dossier de plan

Plan complet pour construire l'application de réservation et de gestion de
**Glow & Co** (studio hair, make-up, nails & spa — Boumhal Bel Air, Hammam-Lif, Ben
Arous, Tunisie), destiné à être exécuté par Claude Code.

## Les décisions déjà prises

| Sujet             | Décision                                                                    |
| ----------------- | --------------------------------------------------------------------------- |
| Forme du produit  | Application dédiée **mono-salon** (pas de multi-tenant, pas de marketplace) |
| Stack             | Next.js 16 + Supabase + TypeScript + Tailwind + shadcn/ui                   |
| Périmètre v1      | Moteur de réservation + agenda, fiches clientes + caisse                    |
| Réservation       | Page publique **et** saisie par la réception                                |
| Langue            | Français uniquement, structure i18n en place pour l'arabe plus tard         |
| Planification     | Praticiennes **et** ressources physiques (cabines, tables, hammam)          |
| Notifications     | **WhatsApp dès le jour 1**, avec repli `wa.me`                              |
| Base de code      | Nouvelle, sans reprise de Joseph Coiff                                      |
| Modèle économique | À décider plus tard                                                         |

## Les fichiers

| Fichier                 | À quoi il sert                                                                |
| ----------------------- | ----------------------------------------------------------------------------- |
| **`CLAUDE.md`**         | Contexte permanent de Claude Code. **À la racine du dépôt.**                  |
| **`KICKOFF-PROMPT.md`** | Les prompts à coller dans ton terminal, phase par phase                       |
| `00-RESEARCH.md`        | Recherche sur Glow & Co, le marché tunisien, WhatsApp, les questions ouvertes |
| `PRD.md`                | Fonctionnalités, rôles, règles métier, critères d'acceptation                 |
| `SCHEMA.md`             | Schéma PostgreSQL complet, normatif                                           |
| `ARCHITECTURE.md`       | Stack, structure, **algorithme du moteur de disponibilité**, sécurité         |
| `ROADMAP.md`            | 8 phases, critères de sortie, risques                                         |

## Mise en place

```bash
mkdir glow-and-co && cd glow-and-co
git init
mkdir docs
cp /chemin/vers/{00-RESEARCH,PRD,SCHEMA,ARCHITECTURE,ROADMAP}.md docs/
cp /chemin/vers/CLAUDE.md .
git add . && git commit -m "docs: project plan"
claude
```

Puis colle le **Prompt 1** de `KICKOFF-PROMPT.md`.

## Les trois choses à retenir

1. **La contrainte d'exclusion sur `occupancy_blocks`** garantit qu'aucun double-booking
   n'est possible, au niveau de la base et pas de l'application. Tout le reste du
   système en découle.
2. **Le temps de pause** (coloration, protéine) libère la praticienne pendant la pose.
   Bien modélisé, c'est du chiffre d'affaires récupéré ; mal modélisé, c'est du chiffre
   d'affaires jeté.
3. **Le repli `wa.me`** rend le produit utilisable le premier jour, sans attendre la
   validation du compte WhatsApp Business par Meta — qui peut prendre des semaines.

## À faire avant la phase 2

`00-RESEARCH.md` §4 liste 9 questions à poser à Safa (nombre de praticiennes, postes
physiques, capacité du hammam, prestations à domicile, acompte mariée, horaires réels,
vente de produits, grille tarifaire, comptes utilisateurs). Les réponses conditionnent
le seed et quelques choix de modélisation.
