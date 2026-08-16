# Recherche — Glow & Co (Hammam-Lif, Tunisie)

> Document de contexte. Sert de base factuelle au PRD. Tout ce qui est marqué
> **[À CONFIRMER]** doit être validé avec Safa (la fondatrice) avant le développement
> de la phase concernée.

---

## 1. Le client

| Champ                          | Valeur                                                                                                                                         |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Nom                            | **Glow & Co**                                                                                                                                  |
| Positionnement affiché         | « STUDIO HAIR & MAKEUP » / logo : « Hair – Make Up – Nails », mention « Bridal Make Up & Spa », EST. 2019                                      |
| Fondatrice                     | Safa Lazrag                                                                                                                                    |
| Adresse                        | Boumhal Bel Air (près de la station-service Shell), Hammam-Lif, Ben Arous, Tunisie                                                             |
| Téléphone                      | 29 340 101                                                                                                                                     |
| Horaires affichés              | 7j/7 • 10h – 19h                                                                                                                               |
| Catégorie Facebook             | Beauté, cosmétique et soins                                                                                                                    |
| Audience Facebook              | ~36 000 abonnés                                                                                                                                |
| Audience Instagram             | ~8 100 abonnés (@glowandco1)                                                                                                                   |
| Avis                           | « Recommandé par 34 % » sur **6 avis seulement** — échantillon trop faible pour être significatif, mais c'est le seul signal public disponible |
| Site web / lien de réservation | **Aucun** — c'est précisément le trou que ce projet comble                                                                                     |

### Ce que révèle le contenu publié

Les stories à la une Instagram et les publications Facebook donnent la carte des
prestations réellement vendues :

- **Protéine** (lissage / traitement protéine) — mis en avant en highlight dédié
- **Soin capillaire**
- **Make Up Glow&Co** (deux highlights distincts → c'est le produit phare)
- **Soin du visage** (une publication « Promo Soin Du Visage » → ils font des promos)
- **Microblading**
- **Nails**
- **Hammam Spa Aroussa** — forfait hammam de mariée avec **brunch**, publié en avril,
  filmé en vidéo. C'est un service « événement », long, à forte valeur.
- **Avis clientes** — highlight dédié → ils collectent déjà des témoignages à la main

### Performance sociale

Les Reels tournent entre **4 000 et 128 000 vues** (plusieurs au-dessus de 40 000).
Pour un institut de quartier à Ben Arous, c'est une audience considérable.

**Conclusion la plus importante de cette recherche :** Glow & Co n'a pas un problème
d'acquisition, il a un problème de **conversion et de gestion**. L'audience existe déjà
et elle est chaude. Chaque demande de rendez-vous passe aujourd'hui par un DM Instagram,
un commentaire Facebook ou un appel au 29 340 101, et se termine sur un agenda papier.

Ce que ça coûte concrètement, et que l'application doit supprimer :

1. **Les DM perdus.** Une audience de 36 K génère un volume de messages qu'une personne
   ne peut pas traiter en continu pendant qu'elle coiffe une cliente.
2. **Les créneaux fantômes.** Sans vue centralisée, on double-book ou on laisse des trous.
3. **Les no-shows.** Aucun rappel automatique aujourd'hui.
4. **Zéro mémoire client.** La formule de couleur, l'allergie, la date du dernier
   microblading — tout est dans la tête de la praticienne.
5. **Zéro chiffre.** Pas de CA par jour, par service, par praticienne. Impossible de
   savoir quel service est rentable.

---

## 2. Contexte marché tunisien

### Acteurs identifiés sur la réservation beauté en Tunisie

| Acteur                                                             | Type                         | Remarque                                                     |
| ------------------------------------------------------------------ | ---------------------------- | ------------------------------------------------------------ |
| [BeautyZayn](https://www.beautyzayn.com/)                          | Marketplace TN + app Android | Annuaire + réservation, positionné « au meilleur prix »      |
| [Rezervy](https://rezervy.io/)                                     | Réservation salon TN         | Orienté coiffure                                             |
| [TunCut](https://www.tuncut.com/)                                  | Marketplace TN               | Multilingue FR/AR/EN, beauté & ongles                        |
| [Glamour.tn](https://glamour.tn/)                                  | Marketplace TN               | Coiffure, spa, massage                                       |
| [Fresha](https://www.fresha.com/lp/en/bt/beauty-salons/in/tunisia) | Global                       | Présent en TN, gratuit pour le salon, monétise les paiements |

**Ce que ça implique pour nous.** Le choix retenu est une **application dédiée à
Glow & Co**, pas une marketplace. C'est le bon appel : sur une marketplace, Glow & Co
serait mis en concurrence directe avec ses voisins, alors que sa force est justement sa
marque et son audience propre. Une app à sa marque capitalise sur les 36 K abonnés au
lieu de les diluer.

Corollaire à garder en tête pendant tout le build : **l'application doit ressembler à
Glow & Co, pas à un SaaS générique.** Logo, typographie, palette (vert sauge / blanc /
doré du logo), photos réelles du salon.

### Intégrations locales disponibles (pour les phases ultérieures)

**Paiement en ligne** — hors périmètre v1, mais à connaître pour les acomptes mariée :

- [Konnect](https://konnect.network/en/services/api-info/) — API de paiement TN, la plus
  développeur-friendly
- [Flouci](https://fr.flouci.com/enterprise) — paiement mobile, API documentée
- Paymee — intégrations e-commerce existantes (module Shopify)
- ClicToPay (Monétique Tunisie) — passerelle carte bancaire historique

**SMS** — plan B si WhatsApp coince :

- [TunisieSMS](https://www.tunisiesms.tn/api-sms/) — API SMS locale
- [WinSMS](https://www.winsms.tn/tunisie-sms-api/) — API SMS locale

---

## 3. WhatsApp — ce qu'il faut savoir avant de coder

Décision produit : **WhatsApp dès le jour 1**. C'est le bon choix pour ce marché — en
Tunisie, une cliente lit un WhatsApp, elle n'ouvre pas forcément un email.

Mais il y a un piège d'implémentation qu'il faut absolument anticiper.

### Le modèle de facturation (état actuel)

Meta est passé d'une facturation **par conversation** à une facturation **par message**
le **1er juillet 2025**. Quatre catégories :

| Catégorie          | Usage                                                   | Coût                                                                            |
| ------------------ | ------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **Service**        | Réponse dans une fenêtre de 24 h ouverte par la cliente | **Gratuit**, sans plafond (le plafond de 1 000/mois a sauté le 1er nov. 2024)   |
| **Utility**        | Confirmation de RDV, rappel, modification               | La moins chère — et **gratuite** si envoyée dans une fenêtre de service ouverte |
| **Authentication** | OTP                                                     | Tarif propre par marché                                                         |
| **Marketing**      | Promos, relances                                        | La plus chère, toujours facturée                                                |

Nos messages transactionnels (confirmation, rappel, annulation) sont des **utility
templates** — la catégorie la moins chère. Les tarifs exacts pour la Tunisie ne sont pas
publiés dans les sources consultées : **[À CONFIRMER]** au moment de l'ouverture du
compte. À l'échelle d'un salon (quelques centaines de RDV/mois), le coût reste marginal.

### Le vrai obstacle : l'accès

L'API WhatsApp Business (Cloud API) exige :

1. Un compte Meta Business **vérifié** (documents d'entreprise — patente, RNE)
2. Un numéro de téléphone **qui n'est pas déjà utilisé sur l'app WhatsApp classique**
3. Des **templates de messages approuvés** par Meta avant tout envoi (délai : de
   quelques heures à quelques jours, et un refus est possible)

Le numéro 29 340 101 est très probablement déjà sur WhatsApp normal. Il faudra soit un
second numéro, soit migrer celui-ci (et perdre l'historique côté app).

### Conséquence sur l'architecture — à ne pas négliger

**Le code ne doit jamais appeler l'API WhatsApp directement.** On passe par une couche
d'abstraction `NotificationChannel` avec deux implémentations dès la v1 :

- `WhatsAppCloudProvider` — l'API officielle, quand le compte est validé
- `WhatsAppLinkProvider` — repli immédiat : on génère un lien `wa.me` pré-rempli que la
  réceptionniste clique pour envoyer le message depuis son propre WhatsApp

Comme ça, le produit est utilisable **le premier jour**, sans attendre la validation
Meta, et le passage à l'API officielle est un changement de variable d'environnement.
C'est le point le plus important de cette section.

---

## 4. Hypothèses métier à valider avec Safa

Ces questions bloquent des décisions de schéma. À poser avant la phase 2.

1. **Combien de praticiennes ?** Et qui fait quoi (une seule fait le microblading ?).
2. **Combien de postes physiques ?** Bacs à shampooing, fauteuils, table de manucure,
   cabine soin visage, salle hammam. Le moteur de disponibilité en dépend directement.
3. **Le hammam accueille-t-il plusieurs personnes en même temps ?** (Forfait mariée avec
   les amies → capacité de salle, pas juste occupée/libre.)
4. **Les prestations à domicile existent-elles ?** (Maquillage de mariée chez la cliente
   le jour J — très courant en Tunisie.) Si oui, il faut un temps de trajet bloqué.
5. **Acompte mariée** — pratiqué aujourd'hui ? Quel montant ? Comment encaissé ?
6. **Horaires réels vs affichés.** « 7j/7 10h-19h » sur Facebook est-il la réalité, ou
   y a-t-il un jour de fermeture, des horaires Ramadan, des mariages tôt le matin ?
7. **Vente de produits** — revendent-ils du soin capillaire au détail ? (Détermine si le
   module stock est utile en v1 ou repoussé.)
8. **Grille tarifaire complète** avec durées réelles par prestation.
9. **Qui utilisera l'admin ?** Safa seule, ou chaque praticienne a son compte ?

---

## Sources

- [Glow & Co | Hammam-Lif | Facebook](https://www.facebook.com/glowandco1/)
- [Glow & Co (@glowandco1) — Instagram](https://www.instagram.com/glowandco1/)
- [BeautyZayn](https://www.beautyzayn.com/) · [Rezervy](https://rezervy.io/) · [TunCut](https://www.tuncut.com/) · [Glamour.tn](https://glamour.tn/) · [Fresha Tunisie](https://www.fresha.com/lp/en/bt/beauty-salons/in/tunisia)
- [Konnect API](https://konnect.network/en/services/api-info/) · [Flouci](https://fr.flouci.com/enterprise)
- [TunisieSMS API](https://www.tunisiesms.tn/api-sms/) · [WinSMS API](https://www.winsms.tn/tunisie-sms-api/)
- [WhatsApp Business API pricing 2026 — SetSmart](https://setsmart.io/blog/whatsapp-business-api-pricing)
