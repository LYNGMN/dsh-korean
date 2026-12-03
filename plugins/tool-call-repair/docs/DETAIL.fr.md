# Réparation d’appels d’outils

Corrige avant exécution les appels d’outils aux arguments manquants ou mal placés, indique à l’IA comment corriger les erreurs irréparables et mémorise les erreurs répétées. Fonctionne entièrement en local sans compte, clé ni internet.

Ceci n'est pas un plug-in officiel de DeepSeek.

## Mode d'emploi

1. Activez **Réparation d’appels d’outils** dans Plug-ins DSH. Fonctionne avec les valeurs par défaut.
2. Quittez complètement (⌘Q) puis relancez DSH pour injecter les règles dans le prompt système.
3. Discutez normalement. Les erreurs réparables (comme `description` absent sur `bash`) sont corrigées avant exécution ; les autres reçoivent un conseil de correction.
4. Saisissez `/tool-repairs` pour consulter le journal récent (icône clé à molette dans `/`).

## Règles fournies à l’IA

| Règle | Rôle | Outils |
|---|---|---|
| Écrire les champs requis courts avant les textes longs sans les omettre | Ajouté après l'aide de `bash` dans le prompt système. | Tous les outils |
| `justification` n'est pas une description et ne s'envoie qu'avec `sandbox_permissions` | Ajouté au même endroit. | `bash`, `run_code`, etc. |
| Mistakes made with these tools before; avoid them | Ajoute jusqu'à 5 lignes au démarrage pour les erreurs répétées 2+ fois sur 14 jours. | Outils concernés |

## Fonctionnalités

| Action | Détails | Outils et commandes |
|---|---|---|
| Réparation avant exécution | Remplit `description` vide avec `[auto] début de commande` (60 car.), retire `justification` isolé, parse les tableaux/objets en chaîne JSON et supprime les champs inconnus. Les valeurs de commande, chemins et fichiers restent intacts. | Automatique |
| Conseils sur erreur | Ajoute champs requis, envoyés, manquants et inattendus avec marche à suivre. | Automatique |
| Apprentissage | Enregistre uniquement noms d'outils et champs et transforme les répétitions en règles au démarrage. | Automatique |
| Journal | Résume appels réparés/échoués par outil et erreur, règles et habitudes du modèle. | `/tool-repairs` |
| Demander un correctif | Prépare un prompt pour une autre session ou demande à l'agent actuel de corriger (valeurs masquées en `<value>` et `<path>`). | `/tool-repairs prompt`, `/tool-repairs fix` |
| Effacer le journal | Efface l'historique ; les règles apprises disparaissent au prochain démarrage. | `/tool-repairs reset` |

N'exécute ni n'approuve jamais d'outil ; ne répare que les arguments et n'écrit qu'un seul fichier de statistiques.

## Limitations

- **Quantité et taille** : Conserve 2 000 événements et 100 squelettes d'erreurs ; injecte jusqu'à 5 règles apprises (`learnMaxRules`, 0–20).
- **Limites d'appels** : Sans objet. Aucun service externe appelé.
- **Connexion et autorisations** : Sans objet. Aucun compte ni clé requis.
- **Fraîcheur des données** : Règles apprises chargées au démarrage ; les nouvelles erreurs s'appliquent au prochain lancement. `/tool-repairs` lit à la demande.
- **Fonctions non prises en charge** : N'invente pas `file_path` ou `old_string` ni ne devine un JSON cassé. Le streaming affiche la sortie brute jusqu'à la fin de l'appel.
- **État du service** : S'appuie sur `llm/stream` et les schémas DSH ; à revérifier après mise à jour.
- **Coût** : Gratuit. Ajoute ~60 tokens en anglais plus ~10 par règle apprise ; reconstruit le cache KV à la première requête après bascule.
- **Confidentialité et stockage** : Stocke uniquement noms d'outils, champs et squelettes masqués dans `~/.dsh/dsh-tool-arg-hints/stats.json` (mode `600`). Jamais de commandes, chemins ou fichiers.
- **Région et langue** : La sortie de `/tool-repairs` et le menu suivent la langue DSH ; les règles et conseils pour l'IA restent en anglais.
- **Réseau** : Non requis ; tout est traité localement.

## Paramètres

Valeurs par défaut dans `cordis.patch.yml` :

| Clé | Défaut | Signification |
|---|---|---|
| `enabled` | `true` | `false` désactive le plug-in. |
| `repairArgs` | `true` | Répare les arguments avant exécution. |
| `promptGuide` | `true` | Injecte les règles dans le prompt système. |
| `errorHints` | `true` | Ajoute des indices aux erreurs d'arguments. |
| `learn` | `true` | Enregistre les erreurs répétées. |
| `learnThreshold` | `2` | Seuil d'occurrences (1–100). |
| `learnWindowDays` | `14` | Fenêtre en jours (1–365). |
| `learnMaxRules` | `5` | Règles apprises max (0–20). |

## Désactivation et désinstallation

- Désactiver : désactivez cette carte dans Plug-ins.
- Vider l'historique : `/tool-repairs reset`.
- Désinstaller : `./install.sh --remove` ou **Supprimer**. Supprimez `~/.dsh/dsh-tool-arg-hints/` manuellement au besoin.
