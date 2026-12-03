# Récupération de révision automatique

Réduit les blocages d'outils lorsque la révision automatique (Auto review) de DSH échoue pour cause de limite de débit ou d'erreur temporaire. Encapsule uniquement les flux de révision (`purpose: 'auto-review'`), réessaie en cas d'échec transitoire et bascule vers une approbation manuelle après épuisement.

Ceci n'est pas un plug-in officiel de DeepSeek.

## Mode d'emploi

1. Activez **Récupération de révision automatique** dans Plug-ins DSH.
2. Utilisez une session avec **Auto review** activé ; les réglages par défaut (`maxRetries: 3`, `initialDelayMs: 500`, `maxDelayMs: 8000`, `jitterRatio: 0.2`, `askOnFailure: true`, `reasonLanguage: 'auto'`) s'appliquent immédiatement.
3. Lorsqu'une erreur `429`, `5xx` ou un délai expiré survient avant un outil, le plug-in patiente et réessaie automatiquement.
4. Si les tentatives échouent toutes, il demande votre approbation manuelle au lieu de bloquer directement l'outil. Vous pouvez aussi configurer `fallback` dans `cordis.patch.yml`.

## Fonctionnalités

| Action | Détails | Hooks / Options |
|---|---|---|
| Réessai sur erreur transitoire | Réessaie sur `RATE_LIMIT`, `SERVER`, `TIMEOUT`, `TRANSPORT`, `EMPTY_RESPONSE` et `HTTP_429`/`500`/`502`/`503`/`504` avec backoff exponentiel (500 ms initial, max 8 000 ms, jitter `0.2`). | Hook `llm/stream` (`purpose: 'auto-review'`) |
| Mise en tampon du flux | Collecte jusqu'à 2 000 fragments ou 2 Mio par essai pour éviter toute fuite de sortie partielle. | Tampon `collect` |
| Modèle de secours | Avec `fallback: { provider, model }`, bascule à partir de la tentative `fallbackAfter` (`2` par défaut). | `fallback`, `fallbackAfter` |
| Approbation manuelle | Transforme `AUTO_REVIEW_FAILED` en `ask` avec messages traduits dans les 9 langues DSH. | Hook `tools/pre-execute` (`askOnFailure: true`) |
| Langue du motif | Avec `reasonLanguage: 'auto'`, demande de rédiger `reason` de refus dans la langue d'affichage active de DSH. | `reasonLanguage` |

N'écrit rien sur disque, ne contourne jamais un vrai refus (`AUTO_REVIEW_DENIED`) et ne renvoie jamais `allow` tout seul.

## Limitations

- **Quantité et taille** : Tampon maximal de 2 000 fragments (`MAX_COLLECT_CHUNKS`) ou 2 Mio (`2 * 1024 * 1024` octets) par flux. Le détail d'erreur affiché est tronqué à 240 caractères. Plages valides : `maxRetries` 0–10, `initialDelayMs` 10–60 000 ms, `maxDelayMs` `initialDelayMs`–120 000 ms, `jitterRatio` 0–1.
- **Limites d'appels** : Ne supprime pas les limites du compte, mais réduit les interruptions. Ne réessaie pas les erreurs d'authentification, `quota`, dépassement de contexte ou annulation (`AbortError`/`ABORTED`).
- **Connexion et autorisations** : Utilise les identifiants du fournisseur configuré dans DSH. Avec `askOnFailure`, une validation humaine est requise ; sans interface interactive (`headless`), l'appel échoue.
- **Fraîcheur des données** : Sans objet. Aucun cache ; traite les flux de révision en temps réel.
- **Fonctions non prises en charge** : Sans effet si Auto review est désactivé ou sur les conversations ordinaires (`purpose !== 'auto-review'`). Préserve les refus `AUTO_REVIEW_DENIED`. Ne change pas de modèle sans `fallback` ; les appels validés manuellement s'exécutent sans révision automatique.
- **État du service** : Dépend des hooks `llm/stream`, `tools/pre-execute` et du code `AUTO_REVIEW_FAILED` ; à revérifier après mise à jour DSH.
- **Coût** : Plug-in gratuit ; les réessais et appels `fallback` restent facturés selon le tarif du fournisseur de modèles.
- **Confidentialité et stockage** : Aucune écriture disque. Par défaut les réessais restent sur le même modèle ; activer `fallback` transmet l'entrée de révision au fournisseur de secours configuré.
- **Région et langue** : Aucune restriction. Les invitations d'approbation couvrent les 9 langues DSH et `reasonLanguage: 'auto'` demande le motif dans la langue active (l'anglais garde le texte d'origine).
- **Réseau** : Nécessite internet pour appeler le modèle de révision. Hors ligne, les réessais s'épuisent puis basculent vers l'approbation manuelle ou échouent.

## Désactivation et désinstallation

- Désactiver : désactivez la carte dans Plug-ins DSH pour revenir aussitôt au comportement natif.
- Désinstaller : `./install.sh --remove` ou **Supprimer** ; aucun dossier de données n'est laissé.
