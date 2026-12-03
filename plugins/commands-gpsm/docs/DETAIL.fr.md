# Commandes GPSM

Permet de choisir des compétences parmi les packs `gstack`, `pstack`, `superpowers` et `matt` par rôle de développement dans DeepSeek Harness (DSH). Lit `~/.agents/skills/gpsm/*/SKILL.md` et `~/.agents/skill-hints.json` pour alimenter le groupe **GPSM** du menu `/` et développer le guide choisi lors de l'envoi.

Ceci n'est pas un plug-in officiel de DeepSeek.

## Mode d'emploi

1. Activez **Commandes GPSM** dans Plug-ins DSH (requiert des guides dans `~/.agents/skills/gpsm/*/SKILL.md`).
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
| Interface en 9 langues | Traduit titres, résumés, puces et en-têtes pour 17 rôles intégrés (`gpsm` + 16 rôles de workflow). | `ROLE_TITLE`, `ROLE_SUMMARY` |

Lit uniquement les fichiers de guide locaux et développe la puce sélectionnée à l'envoi sans rien modifier sur disque.

## Limitations

- **Quantité et taille** : La traduction intégrée couvre 17 rôles (index `gpsm` inclus). Les fichiers `gpsm-*` supplémentaires affichent le titre et le résumé issus du fichier.
- **Limites d'appels** : Sans objet. Aucun appel externe ; lecture locale via `GET /api/dsh-gpsm` (rafraîchissement au focus limité à toutes les 5 s).
- **Connexion et autorisations** : Aucun compte ni clé requis ; nécessite uniquement la lecture de `~/.agents/skills/gpsm` et `~/.agents/skill-hints.json`.
- **Fraîcheur des données** : Relit le disque avec `cache-control: no-store` à l'ouverture du menu, au focus (5 s) et à l'envoi ; les modifications s'appliquent sans redémarrer DSH.
- **Fonctions non prises en charge** : Si `~/.agents/skills/gpsm` est absent ou vide, le groupe GPSM n'apparaît pas. Le plug-in transmet le guide pour obtenir une recommandation mais n'installe ni n'exécute `gstack`, `pstack`, `superpowers` ou `matt` à lui seul (certains flux `pstack` sont réservés à Claude Code / Codex). Des fichiers en double dans `~/.dsh/skills/gpsm*.md` apparaîtront deux fois dans `/`. Web GUI uniquement (absent en `headless`/CLI).
- **État du service** : Dépend de `inputTriggers`, `uiConversation.userText` et `conversation.user.text.node` ; adaptez vos `SKILL.md` si les packs évoluent.
- **Coût** : Plug-in gratuit ; le guide complet développé consomme des jetons d'entrée chez votre fournisseur LLM.
- **Confidentialité et stockage** : Aucun stockage propre ni envoi autonome ; lit uniquement `~/.agents/skills/gpsm/*/SKILL.md` et `~/.agents/skill-hints.json`. À l'envoi, le guide et votre message partent vers votre fournisseur LLM.
- **Région et langue** : Aucune restriction. Les 17 rôles intégrés suivent les 9 langues DSH ; le corps des `SKILL.md` et les rôles personnalisés restent dans la langue du fichier.
- **Réseau** : Menu et puces fonctionnent hors ligne ; recevoir les recommandations IA exige une connexion vers votre fournisseur LLM.

## Désactivation et désinstallation

- Désactiver : désactivez la carte dans Plug-ins DSH.
- Désinstaller : `./install.sh --remove` ou **Supprimer** ; vos fichiers sources dans `~/.agents/skills/gpsm` restent intacts.
