# Règles d'approbation

Réduit les demandes d'approbation répétitives avant l'exécution d'outils dans DSH en mémorisant les commandes approuvées et en laissant passer les lectures sans demander. Fonctionne uniquement avec les hooks locaux DSH et un fichier local de règles, sans compte ni clé.

Ceci n'est pas un plug-in officiel de DeepSeek.

## Mode d'emploi

1. Activez **Règles d'approbation** dans Plug-ins DSH.
2. Les vérifications en lecture seule (`git status`, `git diff`, `gh pr view`, `gh api` GET, etc.) passent automatiquement sans demande.
3. Sur une carte d'approbation `bash`, vérifiez le préfixe affiché au-dessus du bouton et cliquez sur **Toujours autoriser** pour exécuter l'appel et enregistrer la règle.
4. Gérez vos règles avec `/allow` (affiché dans le menu `/` sous **Règles d'approbation**).
5. Au besoin, choisissez **Vibe Coding** (`/permission vibe-coding`) ou **Risques uniquement** (`/permission ask-risky`) dans le sélecteur de mode d'accès.

Exemples de commandes :

- `/allow` — Afficher les règles enregistrées et jusqu'à 10 appels récents
- `/allow last` — Enregistrer la dernière commande approuvée pour tous les dossiers
- `/allow last here` — Limiter cette règle au dossier où la commande a été lancée
- `/allow add npm test` — Ajouter une règle manuellement
- `/allow remove 1` — Supprimer la règle n° 1
- `/allow off` / `/allow on` — Mettre en pause ou réactiver les règles et le préréglage lecture seule

## Fonctionnalités

| Action | Détails | Outils |
|---|---|---|
| Préréglage lecture seule | Autorise sans confirmation les lectures `git`, requêtes `gh`, `gh api` GET et `curl` GET HTTPS vers `curlHosts` (`api.github.com` par défaut). | `readOnlyPreset: true` |
| Règles persistantes | Enregistre des préfixes de commande via **Toujours autoriser** ou `/allow last` / `/allow add`. | Bouton **Toujours autoriser**, `/allow` |
| Mode Vibe Coding | Exécute directement modifications dans le projet, installations, nettoyage sûr des caches (`dist`, `.next`, `build`, `coverage`, `node_modules/.cache`, etc.), `chmod +x`/`755` relatif, écritures heredoc relatives et MCP en lecture ; demande uniquement hors projet, commandes sensibles, secrets ou MCP d'écriture. | **Vibe Coding** (`/permission vibe-coding`) |
| Mode Risques uniquement | Accès complet sans révision automatique par modèle ; demande seulement pour la liste sensible et les MCP protégés. | **Risques uniquement** (`/permission ask-risky`) |
| Dossiers de compétences | Autorise l'écriture dans `~/.gstack`, `~/.impeccable`, `~/.agents`, `~/.dsh/skills` et liens `skills` résolus, ainsi que la lecture dans les dossiers de plug-ins/compétences. | `skillFolders`, `skillReadPreset` |
| Protection MCP | Laisse passer les serveurs MCP installés (`allowInstalledMcp`) ou dans `trustedMcpServers` ; contrôle les autres selon `guardMcpTools`. | `guardMcpTools`, `allowInstalledMcp` |
| Messages localisés | Traduit les refus de révision automatique et demandes d'élévation dans les 9 langues DSH. | Automatique |

Enregistre uniquement les règles et l'état de pause dans `~/.dsh/dsh-approval-rules/rules.json`. Ne valide jamais automatiquement la liste sensible (sauf `allowDangerRules: true`) et ne rejette aucun appel de lui-même.

## Limitations

- **Quantité et taille** : Jusqu'à 8 mots par préfixe (120 caractères max par mot). Mémorise jusqu'à 300 appels en attente (`MAX_CALLS`) et affiche jusqu'à 10 entrées récentes (`MAX_RECENT`) via `/allow`.
- **Limites d'appels** : Sans objet. Aucun appel externe ; cache disque de 15 s pour les dossiers de compétences et de 10 s pour la liste MCP.
- **Connexion et autorisations** : Aucun compte ni clé requis. Fichier stocké en droits propriétaire uniquement (dossier `0700`, fichier `0600`). Inactif sur les profils `headless`.
- **Fraîcheur des données** : `/allow` prend effet immédiatement ; les dossiers de compétences et serveurs MCP sont relus toutes les 15 s et 10 s.
- **Fonctions non prises en charge** : La syntaxe non analysable (`$(...)`, backticks, redirections `>`, `&`, `<`, sous-shells), l'exécution indirecte (`bash -c`, `node -e`, `python3 -c`, `eval`, `xargs`, `env`) et suppressions, push sur branche principale, fusions, déploiements, secrets ou écritures externes demandent toujours confirmation. Les commandes chaînées exigent que chaque segment corresponde. Le bouton **Toujours autoriser** ne s'affiche que sur les cartes `bash`. Un mode choisi sur l'écran d'accueil peut nécessiter une nouvelle sélection une fois la session ouverte.
- **État du service** : Dépend des slots UI internes de DSH et de la table `presets` dans `cordis.patch.yml` ; à revérifier après mise à jour DSH.
- **Coût** : Gratuit. Sans API payante ni coût de jetons de révision en modes **Vibe Coding** et **Risques uniquement**.
- **Confidentialité et stockage** : Aucun envoi externe. Règles enregistrées dans `~/.dsh/dsh-approval-rules/rules.json` (ou `$DSH_HOME/dsh-approval-rules/rules.json`) et cache du contour d'icône dans `localStorage` (`dsh-approval-rules:shield`).
- **Région et langue** : Aucune restriction. `/allow`, cartes et modes suivent les 9 langues DSH.
- **Réseau** : Fonctionne hors ligne.

## Désactivation et désinstallation

- Désactiver : désactivez la carte dans Plug-ins ou lancez `/allow off`.
- Désinstaller : `./install.sh --remove` ou **Supprimer** ; supprimez `~/.dsh/dsh-approval-rules/rules.json` manuellement si besoin.
