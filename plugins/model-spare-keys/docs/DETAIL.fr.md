# Clés de secours de modèle

Enregistre jusqu'à 4 clés API de secours (emplacements 2–5) par fournisseur de modèle et bascule automatiquement vers la clé suivante lorsque la clé active échoue pour erreur d'authentification (401/403), de quota/solde (402) ou de limite de débit (429) avant toute sortie. Le champ principal reste intact grâce à la redirection via `*_ACTIVE_KEY`.

Ceci n'est pas un plug-in officiel de DeepSeek.

## Mode d'emploi

1. Activez **Clés de secours de modèle** sur la page Plug-ins de DSH.
2. Dans **Paramètres → Modèles**, ouvrez `llm-deepseek` (`DEEPSEEK_API_KEY`) ou un fournisseur `llm-pi-ai` configuré avec `apiKeyEnv` et enregistrez sa clé principale.
3. Dans le panneau **Clés de secours du modèle** sous la carte, saisissez vos clés de secours à partir de la Clé 2 puis cliquez sur **Enregistrer les clés**.
4. Dans une discussion, choisissez **Clés de modèle** (`/model-keys`) via le menu `/` ou saisissez une commande.

Exemples de commandes :

- `/model-keys` — afficher l'état des emplacements de tous les fournisseurs
- `/model-keys next deepseek-official` — passer à la clé suivante
- `/model-keys sync deepseek-official` — revenir à la clé 1 (principale)

## Fonctionnalités

| Action | Détails | Outils et commandes |
|---|---|---|
| Basculement auto | Passe à la clé disponible suivante et relance la requête en cas d'erreur avant toute sortie visible. | Hook `llm/stream` |
| Panneau de secours | Enregistre les clés 2–5 dans Paramètres → Modèles avec masquage et indicateur d'état actif. | Paramètres → Modèles → **Clés de secours du modèle** |
| Consultation d'état | Affiche l'état (`active`, `ready`, `resting`) en texte ou JSON sans exposer les clés. | `/model-keys status [route]` / `/model-keys describe <route>` |
| Bascule manuelle | Passe à la clé suivante ou revient à la première en réinitialisant les pauses. | `/model-keys next <route>` / `/model-keys sync <route>` |
| Journal des bascules | Affiche jusqu'à 50 décisions récentes et l'état de la redirection. | `/model-keys log [route]` |
| Enregistrement par commande | Enregistre des clés via des lignes `REF=valeur`. | `/model-keys set <REF=valeur>` |

Stocke les clés de secours et `*_ACTIVE_KEY` dans le coffre d'identifiants DSH sans modifier la clé principale saisie.

## Limitations

- **Quantité et taille** : Le panneau prend en charge 4 clés de secours par fournisseur (2–5 ; `spareSlots` accepte 1–9). Le journal en mémoire conserve au plus 50 entrées.
- **Limites d'appels** : Aucune limite propre au plug-in ; les clés limitées (429) reposent 60 s (`rateLimitCooldownMs: 60000`) et les clés refusées ou épuisées (401/402/403) reposent 6 h (`rejectedCooldownMs: 21600000`).
- **Connexion et autorisations** : Fonctionne uniquement avec les fournisseurs utilisant `apiKeyEnv` (`llm-deepseek`, `llm-pi-ai`). Les comptes OAuth (comme `deepseek-account`) n'affichent pas de panneau. Un coffre en lecture seule empêche la sauvegarde.
- **Fraîcheur des données** : La découverte des fournisseurs est mise en cache 3 s (`DISCOVERY_TTL_MS: 3000`). Les temps de repos et le journal sont en mémoire et réinitialisés au redémarrage de DSH.
- **Fonctions non prises en charge** : Ne bascule pas si du contenu visible (`text-delta`, `reasoning-delta`, `tool-call-start`, `tool-call-delta`) a déjà été envoyé. Les erreurs réseau/délai, dépassements de contexte, requêtes invalides et annulations ne déclenchent pas de bascule. Plusieurs clés d'un même compte partagent le même solde.
- **État du service** : Encapsule `credentials.resolve` de DSH ; à revérifier après mise à jour de DSH.
- **Coût** : Gratuit ; les frais d'API dépendent des comptes fournisseurs.
- **Confidentialité et stockage** : Les clés restent dans le coffre local DSH (`~/.dsh/.credentials.yaml`, mode 600) et ne sont ni envoyées ni journalisées.
- **Région et langue** : Sans restriction géographique. Panneaux, menu `/` et messages prennent en charge les 9 langues de DSH.
- **Réseau** : La gestion locale fonctionne hors ligne ; le basculement automatique intervient lors des requêtes en ligne.

## Paramètres

| Clé | Défaut | Signification |
|---|---|---|
| `spareSlots` | `4` | Nombre d'emplacements de secours par fournisseur (1–9) |
| `rateLimitCooldownMs` | `60000` | Pause après erreur 429 (ms, 60 s) |
| `rejectedCooldownMs` | `21600000` | Pause après refus ou solde épuisé (ms, 6 h) |
| `exclude` | `[]` | Routes de fournisseurs exclues |

## Désactivation et désinstallation

- Désactiver : Coupez **Clés de secours de modèle** dans Plug-ins DSH pour rétablir la clé principale.
- Désinstaller : Exécutez `./install.sh --remove` ou supprimez depuis la page Plug-ins. Les clés `*_API_KEY_2`–`_5` et `*_ACTIVE_KEY` restent dans le coffre sauf suppression manuelle.
