# Caves

Page ajoutee le 30 octobre 2026 dans Sunflower Manager actuel, menu Caves pres de Dig. Frontend : `src/components/caves/`. Backend : `assets/buildpages/buildCavesData.js`, section `caves`, projection `cavesData` dans le registre existant. Aucun endpoint de jeu ni action de depense.

## Contenu

- Cave placee ou non, tier, construction et Myco Bins : melange enregistre, readyAt, cases restantes et repartition restante lorsque les enregistrements la permettent. Les anciens enregistrements sans type ne deviennent pas des cases connues. Aucune reconstruction de cases cachees ni exposition de seed.
- Simulation du prochain batch : Mushroom, Beetle ou Mud avec selection explicite d'un seul ingredient Mud. Comparaison Active/Try des ingredients, duree, cout de production en Coins et cout de remplacement marchand en Flower. Les monnaies restent separees ; un prix absent reste inconnu.
- Composition et sorties moyennes d'une grille complete de 25 cases, repartition des Beetles et XP d'alimentation Pig correspondante. Pas de bonus Pig Onesie sur les Beetles, pas de recette Slop supposee ni de rentabilite inventee.
- Route de 25 coups de pelle : consommation et cout moyens apres Sturdy Shovel ; cout par utilisation de drill apres Sturdy Drill, sans inventer un nombre optimal de drills pour une grille deja partiellement creusee. Bonus de stock boutique Tool Hoarder presentes separement des outils possedes.
- Prochain tier : island requise, Coins, duree, ingredients et quantites manquantes. Cela ne prouve pas le droit de construire, l'acces a la fonctionnalite ou une action disponible dans le jeu.

## Regles

Lean Compost et Rapid Mycelium utilisent leurs rangs exacts. Premier batch : Mushroom obligatoire, 10 minutes sans reduction Rapid Mycelium. Si l'historique de la ferme manque, le statut premier batch reste inconnu et les valeurs standard sont affichees.

Mushroom Bloom/Beetle Nest remplacent des cases Mud ; Rare Breeds modifie les poids des Beetles ; Twin Beetles applique son esperance d'un Beetle additionnel ; Muddy Bounty et Fungal Harvest modifient les rendements lors de la fouille. Les boosts Mushroom House, Fairy Circle, Mushroom Hat et Bud sont inclus sur les types correspondants.

Les batches lances gardent leur composition capturee et leur readyAt. Changer Try ne modifie que les plans futurs. Les projections obsoletes sont refusees par le selecteur frontend existant.

Sources officielles examinees : depot `sunflower-land/sunflower-land`, revision `c572922d6c7b1bdb699617b83eadd2df5d7e2456`, notamment `types/caveRecipes.ts`, `types/caveTiers.ts`, `types/cavePatch.ts`, `lib/cave.ts`, `lib/mushrooms.ts`, `events/landExpansion/digCaveTile.ts` et `types/game.ts`. Recettes, tiers, XP Beetle et rangs reutilisent le snapshot existant `assets/var/caveDwellers.json`.

## Validation et activation

227 tests backend cibles PASS ; 13 tests frontend cibles PASS, dont trois tests Caves (switch Active/Try, choix du crop Mud, donnees obsoletes/inconnues). Lint et build production PASS. Rendu Chrome sur donnees synthetiques dans une zone de 390 px inspecte, icones chargees ; ce controle ne valide pas un parcours sur ferme reelle.

L'endpoint local `127.0.0.1:2003/getsectionsmeta` ne declarait pas encore `caves` lors de la verification : le backend lance doit charger les nouveaux modules et le frontend doit servir cette version pour utiliser la page avec la ferme reelle. Aucun restart, scanner, acces production, commit ou deploiement effectue dans ce lot.

Presentation compacte : cartes en colonnes sans grands espaces entre rangees, icones avec nom au survol/texte alternatif pour stocks, ingredients, sorties et outils ; notes longues depliables. Rendus synthetiques 390/1100 px controles, trois tests Caves, lint/build PASS. Calculs inchanges.

Selecteurs DList : Mix et Ingredient avec icones, quantite necessaire par batch, cout total de production en Coins et cout marchand en Flower dans chaque ligne ; valeurs du mode Active/Try courant, inconnus preserves. Recherche des ingredients Mud. Les monnaies utilisent leurs icones et les durees le format heures/minutes. Badge Myco Bin retire. Trois tests Caves, lint et build PASS.
