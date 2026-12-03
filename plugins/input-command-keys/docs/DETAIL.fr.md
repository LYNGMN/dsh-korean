# Raccourcis de commandes

Déclenchez plan, objectif, compacter, autorisations, modèle, recherche web et thème clair/sombre au clavier, et affichez le mode plan ainsi que l'objectif actuel sous la zone de saisie. Fonctionne localement dans DSH sans compte, clé ni connexion internet.

Ceci n'est pas un plug-in officiel de DeepSeek.

## Mode d'emploi

1. Activez **Raccourcis de commandes** dans la page des plug-ins DSH.
2. Quittez complètement (⌘Q) puis relancez DSH. Les pastilles `Objectif · Plan · Recherche · Modèle` apparaissent en bas à droite de la zone de saisie.
3. Utilisez les raccourcis ci-dessous dans une discussion. Sous Windows et Linux, remplacez ⌘ par Ctrl.

| Action | macOS | Windows et Linux |
|---|---|---|
| Basculer le mode plan (`/plan`, `/plan off`) | ⌘⇧P | Ctrl+Shift+P |
| Définir ou suspendre l'objectif (`/goal`) | ⌘⇧G | Ctrl+Shift+G |
| Compacter l'historique (`/compact`) | ⌘⇧C | Ctrl+Shift+C (Alt+Shift+C sous Linux) |
| Choisir les autorisations (`/permission`) | ⌘⌥P | Ctrl+Alt+P |
| Choisir le modèle (`/model`) | ⌘⇧M | Ctrl+Shift+M |
| Activer/désactiver la recherche web | ⌘⇧S | Ctrl+Shift+S |
| Basculer thème clair/sombre | ⌘⇧D | Ctrl+Shift+D |

4. Saisissez un objectif puis appuyez sur ⌘⇧G pour l'enregistrer et vider la saisie. Appuyez à vide pour suspendre ou reprendre l'objectif.

## Fonctionnalités

| Action | Détails | Outils et commandes |
|---|---|---|
| Mode plan | Bascule via le raccourci ou la pastille **Plan** ; devient bleu une fois actif. | `/plan`, `/plan off` |
| Objectif | Définit, met à jour, suspend ou reprend depuis la saisie et affiche l'objectif actif dans **Objectif**. | `/goal`, `/goal edit`, `/goal pause`, `/goal resume` |
| Compacter | Compacte l'historique de la discussion en cours. | `/compact` |
| Autorisations et modèle | Ouvre les sélecteurs intégrés de DSH. | `/permission`, `/model` |
| Recherche | Bascule la pastille du plug-in de recherche. | Pastille Recherche |
| Thème | Passe en sombre si la fenêtre est claire, et en clair si elle est sombre. Même si le réglage est « Système », il se fixe sur l'inverse de ce qui s'affiche. Fonctionne sans conversation ouverte. | Réglages DSH → Apparence |
| Personnalisation | Tous les raccourcis sont visibles dans les raccourcis DSH (⌘/ ou Paramètres → Général → Modifier les raccourcis). | Raccourcis DSH |

Ce plug-in envoie uniquement une commande DSH ou ouvre un bouton existant ; il ne modifie aucun fichier. Le seul paramètre qu'il change est l'apparence de DSH (clair/sombre), avec la touche de thème.

## Limitations

- **Quantité et taille** : Sept raccourcis et deux pastilles (Plan et Objectif). Sur une zone étroite, la pastille Objectif n'affiche que l'icône et l'état.
- **Limites d'appels** : Sans objet. Aucun appel externe.
- **Connexion et autorisations** : Sans objet. Aucun compte ni clé requis. Le raccourci d'autorisations ouvre seulement le sélecteur.
- **Fraîcheur des données** : Lit l'état en direct du mode plan et de l'objectif dans DSH sans stockage séparé.
- **Fonctions non prises en charge** : Effacer un objectif n'a pas de raccourci (utilisez la bannière ou `/goal clear`). Sur DSH web, le navigateur réserve ⌘⇧, les raccourcis doivent être définis manuellement. Si Recherche est désactivé, le raccourci indique simplement pourquoi.
- **État du service** : Dépend du service de raccourcis et des emplacements de saisie de DSH ; à revérifier après une mise à jour de DSH.
- **Coût** : Gratuit. Les appels au modèle déclenchés par `/compact` ou `/plan` suivent la facturation normale de DSH.
- **Confidentialité et stockage** : Ne stocke et n'envoie rien. Les touches personnalisées et le thème choisi avec la touche de thème sont enregistrés par DSH.
- **Région et langue** : Les libellés suivent la langue d'affichage de DSH. Les lettres proviennent de l'anglais (S pour Search, D pour Dark, ⌘⌥P car Plan utilise P).
- **Réseau** : Hors ligne pris en charge ; seules les commandes appelant un modèle nécessitent internet.

## Désactivation et désinstallation

- Désactiver temporairement : désactivez cette carte dans Plug-ins pour retrouver la pastille Plan par défaut.
- Désinstaller : exécutez `./install.sh --remove` ou cliquez sur **Supprimer** dans Plug-ins. Aucune donnée résiduelle.
