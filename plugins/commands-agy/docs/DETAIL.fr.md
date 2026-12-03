# Commandes Antigravity

Intègre neuf commandes slash de Google Antigravity CLI 1.5.21 dans le menu `/` de l'interface web DeepSeek Harness (DSH) sous le préfixe `/agy-*`. S'appuie sur les directives embarquées (`prompts.js`) et la route locale `POST /api/dsh-agy-commands/prepare`, sans compte ni CLI Antigravity requis.

Ceci n'est pas un plug-in officiel de Antigravity ou de DeepSeek.

## Mode d'emploi

1. Activez **Commandes Antigravity** dans Plug-ins DSH.
2. Tapez `/` dans la zone de saisie et choisissez une entrée du groupe **Antigravity**, ou tapez `/agy` suivi d'Espace pour ouvrir `/agy-` et filtrer la liste.
3. Vous pouvez aussi saisir `/agy <sous-commande> <tâche>` ou `/agy-boost <tâche>` puis valider par Entrée.
4. `/agy-plan` et `/agy-goal` s'exécutent via les commandes intégrées `/plan` et `/goal` enrichies de la directive ; les sept autres ajoutent le message complet à la file de conversation (`session.prompt(..., 'queue')`).

Exemples :

- `/agy-grill-me Cadrer l'architecture OAuth`
- `/agy-plan Refactoriser le module de facturation`
- `/agy-boost Corriger la condition de concurrence dans la file`
- `/agy-review-agent`

## Fonctionnalités

| Action | Détails | Commande |
|---|---|---|
| Plan | Lance `/plan` avec les consignes de recherche, validation du plan, vérification et synthèse (`off` ou vide garde `/plan` standard). | `/agy-plan [off\|message]` |
| Objectif | Lance `/goal` avec la directive de persévérance jusqu'à achèvement (`pause`, `resume`, `clear` restent standard). | `/agy-goal [<objectif>\|clear\|edit <objectif>\|pause\|resume]` |
| Entretien | Pose les questions une par une avec réponse recommandée jusqu'à compréhension partagée (`ask_user_question`). | `/agy-grill-me [tâche]` |
| Boost | Choisit entre exécution directe ou délégation multi-agent (`subagent`) avec boucle de vérification. | `/agy-boost <tâche>` |
| Travail d'équipe | Mène un entretien puis coordonne le flux Général (`SPEC.md`, jalons et portes tests/revue ; accepte `[skip-interview]`). | `/agy-teamwork [tâche]` |
| Apprendre | Propose des ajouts de règles (`AGENTS.md`) ou compétences (`~/.dsh/skills`) issus des corrections, appliqués après accord. | `/agy-learn [à retenir]` |
| Déboguer | Ajoute la mention d'aide au débogage au message envoyé. | `/agy-debug [problème]` |
| Agent de revue | Lance un `subagent` en lecture seule signalant les points `P1`–`P3` et un verdict (expérimental). | `/agy-review-agent [cible]` |
| Agent profond | Confie la tâche à un `subagent` tenu de prouver chaque résultat par des tests directs (expérimental). | `/agy-deepagent <tâche>` |

Le plug-in ne modifie aucun fichier ni ne contacte d'API externe ; il prépare uniquement la ligne `/plan`/`/goal` ou le message mis en file.

## Limitations

- **Quantité et taille** : La longueur des arguments (`args`) est plafonnée à 40 000 caractères (`MAX_ARGS = 40000`, erreur `400 bad-request` au-delà). `/agy-teamwork` ajoute environ 54 000 caractères (~14 000 jetons). DSH n'exécute qu'une seule commande par ligne.
- **Limites d'appels** : Aucune limite propre au plug-in, mais `/agy-boost`, `/agy-teamwork`, `/agy-review-agent` et `/agy-deepagent` lancent des sous-agents et de nombreux tours soumis aux quotas de votre fournisseur LLM.
- **Connexion et autorisations** : Aucun compte ni CLI Antigravity requis. `/agy-plan` et `/agy-goal` nécessitent `/plan` et `/goal` dans le préréglage de session (présents dans `standard`).
- **Fraîcheur des données** : Directives embarquées statiquement depuis Google Antigravity CLI 1.5.21 dans `prompts.js`.
- **Fonctions non prises en charge** : Uniquement dans le menu `/` de la **Web GUI** (absent en `headless`/CLI). Exclut les commandes sans texte guide (`/schedule`, `/browser`, navigateur par coordonnées, contrôle macOS, `/compact`, `/swarm`). DSH limitant les sous-agents à la profondeur 1, la session principale assure la coordination. `/agy-teamwork` n'inclut que le parcours Général (`teamwork_orchestrator`), sans relecture papier, Lean 4, preuves mathématiques ni optimisation. Seuls `/agy-plan` et `/agy-goal` acceptent les pièces jointes.
- **État du service** : `/agy-review-agent` et `/agy-deepagent` sont expérimentaux. Dépend de `inputTriggers` et de `/plan`/`/goal` ; à revérifier après mise à jour.
- **Coût** : Plug-in gratuit ; les commandes multi-agents peuvent consommer beaucoup de jetons auprès de votre fournisseur LLM.
- **Confidentialité et stockage** : `index.js` n'effectue aucun accès disque ou réseau et ne stocke aucune donnée. `/agy-teamwork` mentionne `~/.dsh/scratch/teamwork/<run_id>/.agents/teamwork/` comme espace temporaire en cours d'exécution ; les invites assemblées partent vers votre fournisseur LLM.
- **Région et langue** : Aucune restriction. Titres, descriptions et erreurs suivent les 9 langues DSH, tandis que les directives envoyées au modèle restent en anglais d'origine.
- **Réseau** : Le menu et `POST /api/dsh-agy-commands/prepare` fonctionnent localement ; obtenir une réponse IA exige une connexion vers votre fournisseur LLM.

## Désactivation et désinstallation

- Désactiver : désactivez la carte dans Plug-ins DSH.
- Désinstaller : `./install.sh --remove` ou **Supprimer** ; aucun dossier de données n'est laissé.
