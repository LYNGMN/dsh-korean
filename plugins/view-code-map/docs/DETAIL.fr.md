# Carte du code

Ajoute un onglet **Carte du code** aux vues de conversation DSH Desktop avec aperçu du dépôt, impact des modifications, notes locales et 6 outils natifs pour l'IA. Fonctionne en local via `codebase-memory-mcp` sans clé API supplémentaire.

Ceci n'est pas un plug-in officiel de DeepSeek.

## Mode d'emploi

1. Téléchargez l'exécutable [Codebase Memory v0.12.1](https://github.com/DeusData/codebase-memory-mcp/releases/tag/v0.12.1) pour votre OS et placez-le dans un dossier accessible par DSH (`/opt/homebrew/bin`, `/usr/local/bin`, `~/.local/bin`, etc.) ou renseignez son chemin absolu dans `executable`.
2. Activez **Carte du code** dans Plug-ins DSH.
3. Ouvrez une conversation dans un dépôt Git et ouvrez l'onglet **Carte du code** (ou via le menu **…**). Les dépôts d'au plus 5 000 fichiers suivis s'activent automatiquement ; au-delà, cliquez sur **Activer dans ce dépôt**.
4. Lors d'une demande de code, les emplacements et notes utiles sont transmis à l'IA ; ensuite, consultez **Zones à vérifier ensemble** et cliquez sur **Demander une vérification** pour insérer une invite dans la zone de saisie sans l'envoyer.
5. Dépliez **Recherche directe · Références IA** pour chercher un symbole, afficher **Appelants** ou **Plan**, ou ajouter des notes sous **Mémoire et précautions du projet**.

## Outils compris par l'IA

6 outils natifs enregistrés pour l'agent DSH :

| Usage | Action | Outil |
|---|---|---|
| Chercher symboles/fichiers | Recherche dans la carte par nom, chemin ou mots-clés (1–12 résultats, défaut 8). | `code_find` |
| Plan d'un fichier | Liste les déclarations et lignes d'un fichier (max 60 symboles) sans tout lire. | `code_outline` |
| Extrait ciblé | Lit uniquement le bloc d'un symbole via `qualified_name` (10–160 lignes, défaut 120). | `code_snippet` |
| Trace d'appels | Suit appelants (`inbound`), appelés (`outbound`) ou les deux sur 1–3 niveaux. | `code_trace` |
| Rappel du contexte | Récupère les zones, fichiers centraux et notes locales enregistrées. | `code_recall` |
| Mémoriser localement | Enregistre `decision`, `caution` ou `fact` uniquement sur demande ou confirmation explicite. | `code_remember` |

## Fonctionnalités

| Action | Détails | Outils |
|---|---|---|
| Aperçu du projet | Résume `README.md` (max 220 car.), dossiers clés, fichiers centraux (max 6) et **Plan** intégré. | **Aperçu du projet** |
| Impact et vérification | Compare l'arbre avant/après requête, liste les appelants et insère une demande de vérification sans toucher au brouillon ni aux pièces jointes. | **Zones à vérifier ensemble** / **Changements depuis le dernier commit** |
| Ouvrir dans la barre latérale | Cliquez sur un fichier pour l'ouvrir à la bonne ligne dans le panneau droit de DSH. | Clic sur le fichier |
| Mémoire du projet | Enregistre, rappelle et supprime localement des notes `Précaution`, `Décision` et `Fait` par dépôt. | **Mémoire du projet** / `code_remember` |
| Couverture non lue | Distingue code non indexé, fichiers partiels (saut à la ligne d'erreur), illisibles (max 12 chacun), formats inconnus (top 5) et fichiers hors code. | **Couverture non lue** |
| Assistance IA auto | Ajoute jusqu'à 3 emplacements et 3 notes aux requêtes de code et complète `bash`/`grep`, `read` et `edit`/`write`. | `agent/pre-step`, `tools/post-execute` |

Ne modifie jamais les fichiers source du dépôt ; écrit uniquement dans `~/.dsh/dsh-code-map/` et insère du texte sur clic explicite.

## Limitations

- **Quantité et taille** : Activation auto jusqu'à 5 000 fichiers Git suivis (`MAX_SURVEY_FILES`) ; au-delà, activation manuelle. L'instantané par requête suit au plus 256 chemins / 16 Mio ; l'impact affiche jusqu'à 8 fichiers et 8 appelants (12 modifiés et 8 impacts vs HEAD). Les indices ajoutent max 3 emplacements et 3 notes ; les compléments d'outils 5 définitions / 1 400 car. ; la mémoire garde 60 notes par dépôt (400 car., 8 fichiers) ; les listes non lues 12 fichiers et `code_snippet` 10–160 lignes (6 000 car.).
- **Limites d'appels** : Sans objet (aucune API payante externe). L'indexation expire à 120s et les requêtes à 6s ; indices prompt à 950ms, notes recherche/lecture à 300ms et impact d'édition à 600ms pour ne pas ralentir l'agent.
- **Connexion et autorisations** : Aucun compte ni clé API supplémentaire. Nécessite le binaire `codebase-memory-mcp` dans le PATH ou `executable`, plus les droits de lecture locaux.
- **Fraîcheur des données** : Réindexe après les tours modifiant des fichiers (ignoré si inchangé depuis moins de 10 min). L'interface actualise toutes les 8s (2.2s en cours d'indexation) ou via **Actualiser la carte**.
- **Fonctions non prises en charge** : Inactif hors dépôt Git. Des requêtes DSH simultanées sur un même dossier ou un changement de répertoire invalident l'impact de la requête. Les fichiers non lus et appels dynamiques manquent dans **Appelants**. **Demander une vérification** n'envoie jamais automatiquement. Les secrets/clés sont refusés en mémoire.
- **État du service** : Dépend de `codebase-memory-mcp` (v0.12.1) et des hooks/emplacements DSH (`agent/pre-step`, `tools/post-execute`, `conversation.view`, `sidebarRight`).
- **Coût** : Gratuit. Indexation et mémoire locales gratuites (les emplacements et notes référencés entrent dans la requête au modèle DSH).
- **Confidentialité et stockage** : Cache (`engine/`), préférences (`workspaces/`), notes (`memories/`), config `.gs` (`engine/xdg-config/`) et compteurs (`metrics.ndjson`, stoppé à 1 Mio, sans code ni prompt) sont stockés sous `~/.dsh/dsh-code-map/` (ou `$DSH_HOME/dsh-code-map/`).
- **Région et langue** : Aucune restriction. L'interface suit la langue DSH (9 langues) avec lexique coréen-anglais (max 10 termes) ; la recherche moteur est centrée sur l'anglais et les sorties d'outils IA sont en anglais.
- **Réseau** : Indexation, recherche et mémoire fonctionnent hors ligne ; internet sert uniquement à télécharger `codebase-memory-mcp` et discuter avec le modèle DSH.

## Paramètres et connexion

| Clé | Défaut | Signification |
|---|---|---|
| `executable` | `codebase-memory-mcp` | Chemin absolu vers l'exécutable `codebase-memory-mcp` |

Dossier de données : `~/.dsh/dsh-code-map/` (ou `$DSH_HOME/dsh-code-map/`) ; route locale : `/api/dsh-code-map`.

## Désactivation et désinstallation

- Désactiver : cliquez sur **Désactiver la carte pour ce dépôt** en bas de l'onglet ou désactivez la carte dans Plug-ins ; l'index et les notes restent en local.
- Désinstaller : `./install.sh --remove` ou **Supprimer** ; supprimez `~/.dsh/dsh-code-map/` manuellement si inutile.
