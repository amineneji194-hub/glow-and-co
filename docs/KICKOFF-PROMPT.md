# Prompt de démarrage — à coller dans Claude Code

## Avant de coller

1. Crée le dépôt et place les documents :

```bash
mkdir glow-and-co && cd glow-and-co
git init
mkdir docs
# copier 00-RESEARCH.md, PRD.md, SCHEMA.md, ARCHITECTURE.md, ROADMAP.md dans docs/
# copier CLAUDE.md à la racine
git add . && git commit -m "docs: project plan"
```

2. Lance `claude` à la racine et colle le bloc ci-dessous.

---

## Prompt 1 — Cadrage et phase 0

```
Lis CLAUDE.md et tous les fichiers de docs/ avant de faire quoi que ce soit.

Contexte : on construit une application de réservation et de gestion pour Glow & Co,
un studio hair / make-up / nails / spa à Hammam-Lif en Tunisie. Application dédiée
mono-salon, en français, sur Next.js 15 + Supabase. Tout le plan est dans docs/.

Avant d'écrire du code, fais-moi trois choses :

1. Un résumé en 10 lignes de ta compréhension du projet, en insistant sur les quatre
   spécificités métier (ressources physiques, temps de pause, forfaits mariée,
   prestations à suivi).
2. La liste des points du plan qui te semblent ambigus, risqués ou contradictoires.
   Sois franc — si quelque chose est mal pensé dans ces documents, dis-le maintenant.
3. Ta proposition de découpage de la phase 0 en commits.

Ensuite, attends ma validation avant de commencer la phase 0.
```

---

## Prompt 2 — Phase 1, le schéma

```
Phase 1 : le schéma de base de données.

Implémente intégralement docs/SCHEMA.md sous forme de migrations Supabase, dans un
ordre qui respecte les dépendances de clés étrangères.

Points d'attention non négociables :
- extensions pgcrypto et btree_gist
- la table occupancy_blocks et sa contrainte d'exclusion GiST — c'est la pièce
  maîtresse de tout le produit, traite-la en premier et avec soin
- tous les triggers listés en §7 de SCHEMA.md
- la fonction normalize_tn_phone() et son trigger sur clients
- les politiques RLS de §11, sur absolument toutes les tables
- seed.sql avec les données de §13

Termine par un test d'intégration qui prouve que deux insertions chevauchantes sur la
même praticienne échouent bien avec le code 23P01. Tant que ce test n'est pas vert, la
phase n'est pas finie.

Puis régénère src/types/database.ts.
```

---

## Prompt 3 — Phase 2, le moteur

```
Phase 2 : le moteur de disponibilité. C'est la partie la plus importante du projet.

Implémente get_availability() et create_booking() en suivant précisément l'algorithme
de docs/ARCHITECTURE.md §4, puis la copie TypeScript dans lib/availability/.

Écris les tests AVANT ou EN MÊME TEMPS que l'implémentation, pas après. Les 12 cas
limites de ARCHITECTURE.md §4.3 doivent chacun avoir leur test, en particulier :
- le temps de pause qui libère la praticienne pendant la pose
- la ressource occupée alors que la praticienne est libre
- la concurrence : 10 requêtes simultanées sur le dernier créneau, 1 seule doit passer
- le changement d'heure

Aucune interface dans cette phase. Uniquement le moteur et sa suite de tests.
```

---

## Prompts suivants

Une phase par prompt, en reprenant le même format :

```
Phase N : <titre de la phase dans docs/ROADMAP.md>.

Implémente cette phase en suivant docs/ROADMAP.md et docs/PRD.md.
Rappelle-moi les critères de sortie de la phase avant de commencer, et vérifie-les un
par un à la fin.
```

---

## Deux réflexes utiles pendant le build

**Quand quelque chose semble bancal.** Dis-le à Claude Code explicitement :
« ce que tu viens d'écrire ne respecte pas la règle N de CLAUDE.md, corrige ». Les
règles sont numérotées pour ça.

**Avant chaque nouvelle phase.** `git commit` propre, et relance une session fraîche —
Claude Code relira CLAUDE.md et repartira sur un contexte net plutôt que de traîner
l'historique de la phase précédente.
