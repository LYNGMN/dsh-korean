# Étapes de travail

Ajoute un onglet **Étapes** aux vues de conversation DSH Desktop ainsi qu'une pastille à 6 points dans l'en-tête pour afficher l'avancement Git de la session, de la branche au déploiement, et la prochaine approbation attendue. Embarque également la compétence `git-message-writing` pour rédiger et vérifier les messages de commit et PR.

Ceci n'est pas un plug-in officiel de Git ou de DeepSeek.

## Mode d'emploi

1. Activez **Étapes de travail** dans Plug-ins DSH.
2. Ouvrez une conversation dans un dépôt Git (ou un dossier contenant plusieurs dépôts) et sélectionnez l'onglet **Étapes** (ou via le menu **…**).
3. Consultez la carte **Actuel** en haut pour voir l'étape, les commits/fichiers sortants et l'action suivante, ou cliquez sur la pastille d'en-tête.
4. Aux étapes d'approbation (Partager, Fusionner, Déployer), le badge **Approbation requise** s'affiche. Cliquez sur **Insérer dans le champ** pour placer la demande suggérée au curseur, puis relisez et envoyez manuellement.
5. Appelez `/git-message-writing` (ou laissez l'agent l'utiliser avant commits/PR) pour formater et valider vos messages.

## Fonctionnalités

| Action | Détails | Outils |
|---|---|---|
| Suivi en 6 étapes | Suit **1. Branche → 2. Commit → 3. Vérifier → 4. Partager (Push · PR) → 5. Fusionner → 6. Déployer**. | Onglet **Étapes** / pastille |
| Preuve de vérification | Vérifie les commandes de test/build réussies dans la session (et les modifications ultérieures), ou les tâches terminées. | Étape 3 **Vérifier** |
| Aperçu sortant | Affiche jusqu'à 20 messages de commit sortants, compteurs de fichiers/lignes et jusqu'à 30 fichiers non commités exclus. | Section **Sortant** |
| État PR GitHub | Lit le numéro, brouillon/fermé, contrôles CI et revues via `gh pr view`, avec alertes de session ou d'échec. | Badges étapes 4–5 |
| Suivi multi-dépôts | Dans un dossier parent multi-dépôts, suit automatiquement le dépôt actif de la session ou permet d'en fixer un. | Sélecteur **Dépôt** |
| Demande & glossaire | Insère une requête suggérée sans envoi auto et associe explications simples et termes Git. | **Insérer dans le champ** / **Glossaire** |
| Compétence messages | Enregistre `git-message-writing` et son vérificateur `check-message.mjs` dans DSH. | `/git-message-writing` |

Strictement en lecture seule : n'exécute jamais `git fetch`, `git push`, `git merge` ni aucune écriture.

## Limitations

- **Quantité et taille** : Affiche au plus 20 commits sortants (titre max 200 car.), 30 fichiers non commités et 3 noms de contrôles en échec. L'exploration multi-dépôts parcourt 3 niveaux et 600 dossiers max pour lister jusqu'à 40 dépôts ; inspecte les 600 derniers événements et 60 commandes.
- **Limites d'appels** : Sans objet (aucune API payante). Interroge `/api/dsh-git-stage` toutes les 10s si visible ; le serveur met en cache les PR 30s, la branche de base 60s et la liste de dépôts 10s (délai max 5s par commande CLI).
- **Connexion et autorisations** : Étapes 1–3 sans connexion. Les étapes 4–5 nécessitent `gh` CLI installé et authentifié via `gh auth login`.
- **Fraîcheur des données** : Le pied indique l'heure de lecture et rafraîchit toutes les 10s, après activité d'outils ou changement de tâches/état (plus **Actualiser maintenant**). Sans `git fetch`, les fusions distantes tierces n'apparaissent qu'après synchronisation locale.
- **Fonctions non prises en charge** : Lecture seule : ne crée pas de branche, ne commite, ne pousse, ne fusionne ni ne tague directement. Ne lit pas les journaux de déploiement réels (déduit via `wrangler.*`, `scripts.deploy` ou tags `v*`). Pas de prise en charge PR hors GitHub.
- **État du service** : Dépend des emplacements officiels DSH (`conversation.view`, `conversation.session.header.utilities`, `skills`) et des formats de sortie locaux de `git` et `gh`.
- **Coût** : Gratuit.
- **Confidentialité et stockage** : Aucun envoi de code ou conversation (seul `gh pr view` interroge la PR de la branche). Aucun fichier créé sur disque ; seul le dépôt épinglé par session est stocké dans `localStorage` (`dsh-git-stage:repo:<sessionId>`).
- **Région et langue** : Aucune restriction. Interface, glossaire et requêtes suivent la langue DSH (9 langues) ; la compétence `git-message-writing` est rédigée en coréen.
- **Réseau** : Étapes 1–3 et compétence utilisables hors ligne ; internet requis uniquement aux étapes 4–5 pour `gh`.

## Désactivation et désinstallation

- Désactiver : désactivez la carte dans Plug-ins ; vos dépôts et l'historique Git restent inchangés.
- Désinstaller : `./install.sh --remove` ou **Supprimer** ; aucun dossier de données laissé (seules d'éventuelles clés `dsh-git-stage:repo:*` dans `localStorage`).
