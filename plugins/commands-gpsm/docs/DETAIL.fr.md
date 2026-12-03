# Commandes GPSM

Permet de choisir des compétences parmi les packs `gstack`, `pstack`, `superpowers` et `matt` par rôle de développement dans DeepSeek Harness (DSH). Affiche les 17 guides par rôle inclus dans le plug-in (`~/.agents/skills/gpsm` est prioritaire s'il existe) dans le groupe **GPSM** du menu `/` et, à l'envoi, ajoute au message le guide choisi adapté à cet ordinateur. Si les quatre packs manquent, vérifiez-les et complétez-les avec `/gpsm-setup`.

Ceci n'est pas un plug-in officiel de DeepSeek.

## Mode d'emploi

1. Activez **Commandes GPSM** dans Plug-ins DSH. La première fois, tapez `/gpsm-setup` dans la zone de saisie pour vérifier que les quatre packs sont utilisables dans DSH, puis `/gpsm-setup installer` pour compléter ce qui manque.
2. Tapez `/` dans la zone de saisie et choisissez un rôle sous **GPSM**, ou filtrez par commande ou titre (ex. `/gpsm-re`, `/rev`).
3. Une fois la puce (ex. `GPSM · Revue`) insérée, ajoutez votre contexte avant ou après puis envoyez.
4. L'IA présente la liste des compétences, en recommande 1 ou 2 avec justification selon le contexte et attend votre choix.

Exemples :

- `/gpsm-plan` Revoir la conception de connexion OAuth
- `/gpsm-review` Vérifier les changements avant la PR de facturation
- `/gpsm-test` Écrire un test de non-régression pour les timeouts API
- `/gpsm` Trouver le rôle adapté à la tâche en cours

## Fonctionnalités

| Action | Détails | Outils / Route |
|---|---|---|
| Groupe GPSM dans `/` | Ajoute le groupe **GPSM** (`order: 1.5`, entre commandes et compétences) avec recherche par rôle, commande ou sous-suite. | Menu `/` → **GPSM** |
| Puce de rôle | Insère `GPSM · <rôle>` dans la saisie et affiche la même puce compacte dans les messages envoyés. | `inputTriggers`, `conversation.user.text.node` |
| Expansion en direct | Relit `GET /api/dsh-gpsm` (`no-store`) à l'envoi et injecte le bloc `<gpsm-guide>` complet pour l'IA. | `GET /api/dsh-gpsm` |
| Vérifier et installer les packs | `/gpsm-setup` affiche, pour chaque pack, les compétences prêtes, celles qui n'existent que sous leur nom d'origine (`/review`) et celles qui manquent ; `/gpsm-setup installer` télécharge uniquement les packs manquants à un commit fixe et crée des enveloppes `~/.dsh/skills/<pack>-<nom>.md`. Si un guide comporte des compétences manquantes, l'IA propose l'installation via l'outil `gpsm_setup`, qui ne s'exécute que si vous cliquez vous-même pour approuver dans la fenêtre d'approbation de DSH. | `/gpsm-setup`, `gpsm_setup` |
| Corps adapté à cet ordinateur | À l'envoi, remplit le tableau des exécutables du guide avec les chemins réels, marque les compétences manquantes comme non installées et celles qui n'existent que sous leur nom d'origine comme pas encore disponibles ici sous le nom GPSM (avec leur `/nom` actuel). Les lignes du menu affichent aussi ces nombres. | `GET /api/dsh-gpsm` |
| Interface en 9 langues | Traduit titres, résumés, puces et en-têtes pour 17 rôles intégrés (`gpsm` + 16 rôles de workflow). | `ROLE_TITLE`, `ROLE_SUMMARY` |

Lit uniquement les fichiers de guide. N'écrit des fichiers que lorsque vous tapez `/gpsm-setup installer` ou approuvez `gpsm_setup` dans la fenêtre d'approbation, et ne touche jamais aux fichiers existants.

## Limitations

- **Quantité et taille** : La traduction intégrée couvre 17 rôles (index `gpsm` inclus). Les fichiers `gpsm-*` supplémentaires affichent le titre et le résumé issus du fichier.
- **Limites d'appels** : Aucun appel d'API externe. Le menu et le corps lisent uniquement des fichiers locaux via `GET /api/dsh-gpsm` (rafraîchissement au focus limité à toutes les 5 s). Seul `/gpsm-setup installer` télécharge des dépôts GitHub avec `git`, une fois par pack.
- **Connexion et autorisations** : Aucun compte ni clé d'API requis. Le menu nécessite seulement la lecture du dossier personnel ; l'installation nécessite l'exécutable `git` et l'écriture dans `~/.agents/sources` et `~/.dsh/skills`. `gpsm_setup`, appelé par l'IA, ouvre toujours une fenêtre d'approbation, quels que soient vos réglages d'autorisations.
- **Fraîcheur des données** : Relit le disque avec `cache-control: no-store` à l'ouverture du menu, au focus (5 s) et à l'envoi ; les modifications s'appliquent sans redémarrer DSH.
- **Fonctions non prises en charge** : N'exécute jamais le code des compétences téléchargées. Les étapes qui demandent les outils `bin/` ou le navigateur (`browse`) de gstack nécessitent l'installation officielle de gstack à part (`./setup`, bun requis). Ne met pas à jour les sources téléchargées vers de nouvelles versions, et certains flux `pstack` sont réservés à Claude Code / Codex. `codex` et `claude-code` (gstack), `using-superpowers`, ainsi que `poteto-mode` et `poteto-help` (pstack) sont volontairement exclus dans DSH. Les nouvelles enveloppes peuvent n'apparaître dans `/` qu'après avoir quitté DSH avec ⌘Q puis l'avoir rouvert. Des fichiers en double dans `~/.dsh/skills/gpsm*.md` apparaîtront deux fois dans `/`. Web GUI uniquement (absent en `headless`/CLI).
- **État du service** : Dépend de `inputTriggers`, `uiConversation.userText` et `conversation.user.text.node` ; si les packs évoluent, les guides doivent aussi être adaptés. L'installation nécessite l'accès à GitHub (`garrytan/gstack`, `obra/superpowers`, `backnotprop/pstack`, `mattpocock/skills`), et les commits fixes changent quand la version de ce plug-in augmente.
- **Coût** : Plug-in gratuit ; le guide complet développé consomme des jetons d'entrée chez votre fournisseur LLM.
- **Confidentialité et stockage** : Rien n'est envoyé à l'extérieur. L'installation télécharge les sources dans `~/.agents/sources/<auteur>/<dépôt>` (ou dans `~/.dsh/dsh-gpsm/sources` si un autre dossier s'y trouve déjà) et crée les enveloppes dans `~/.dsh/skills/<pack>-<nom>.md`. Télécharger les quatre packs occupe environ 150 Mo. À l'envoi, le guide et votre message partent vers votre fournisseur LLM.
- **Région et langue** : Aucune restriction. Les 17 rôles intégrés suivent les 9 langues DSH ; le corps des `SKILL.md` et les rôles personnalisés restent dans la langue du fichier.
- **Réseau** : Menu et puces fonctionnent hors ligne. Recevoir les recommandations IA exige une connexion vers votre fournisseur LLM, et télécharger les sources avec `/gpsm-setup installer` exige une connexion à GitHub (généralement quelques dizaines de secondes).

## Désactivation et désinstallation

- Désactiver : désactivez la carte dans Plug-ins DSH.
- Désinstaller : `./install.sh --remove` ou **Supprimer**. Les fichiers créés par l'installation restent : supprimez dans `~/.dsh/skills` les fichiers portant la mention `@dsh-korean/commands-gpsm` sous la première ligne, ainsi que le dossier `~/.dsh/dsh-gpsm`. Les packs téléchargés dans `~/.agents/sources` peuvent servir à d'autres outils : vérifiez avant de les supprimer.
