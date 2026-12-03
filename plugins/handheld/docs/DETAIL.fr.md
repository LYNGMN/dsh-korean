# Espace mobile

Suivez vos sessions DSH, envoyez des messages, répondez aux approbations et questions et examinez les modifications de code depuis une application web installable (PWA) sur votre téléphone. La passerelle écoute uniquement sur `127.0.0.1:3090` et passe à distance par Cloudflare Tunnel et Cloudflare Access.

Ceci n'est pas un plug-in officiel de DeepSeek.

## Mode d'emploi

1. Activez **Espace mobile** dans Plug-ins DSH.
2. Installez `cloudflared` sur votre Mac et créez un tunnel ainsi qu'une application Cloudflare Access (voir le [guide Cloudflare](setup-cloudflare.en.md)).
3. Exécutez l'assistant dans le dossier du kit pour enregistrer l'URL mobile, le domaine d'équipe Access, le tag AUD, les e-mails autorisés et le jeton du tunnel :
   ```bash
   node plugins/handheld/scripts/configure.mjs
   ```
4. Redémarrez DSH Desktop.
5. Ouvrez `https://<votre-domaine>/h/` sur votre téléphone, connectez-vous via Access puis ajoutez la page à l'écran d'accueil.
6. Ouvrez l'application depuis l'icône et activez les notifications dans les réglages.

## Fonctionnalités

| Action | Détails | Route / Fonction |
|---|---|---|
| Sessions et espaces | Consulter sessions et espaces, créer une session ou créer une branche de discussion (`fork`). | `/h/`, `/h/api/sessions`, `/h/api/workspaces` |
| Discussion en direct | Voir réponses en streaming, raisonnement et outils ; envoyer en file d'attente ou immédiatement (`steer`). | `/h/live`, `/h/api/sessions/:id/prompt` |
| File et contrôle | Modifier, supprimer ou prioriser un message en attente, et annuler une tâche en cours. | `/h/api/sessions/:id/queue/:itemId`, `cancel` |
| Approbations et questions | Autoriser, refuser ou répondre manuellement aux demandes et revues de plan (aucune approbation automatique). | `/h/api/pending/:id` |
| Notifications Web Push | Envoie des alertes VAPID (`ES256`) pour approbations, questions, plans et fins de tour (jusqu'à 20 appareils). | `/h/api/push/*` |
| Diffs, docs et étapes Git | Voir les diffs par tour/outil, fichiers Markdown (`.md`/`.markdown`) de l'espace, listes de tâches et étapes Git en lecture seule. | `DiffSheet`, `document`, `stages` |
| Commandes, modèles et sous-agents | Exécuter des commandes `/`, changer de modèle, dictée vocale du navigateur et lecture des sous-agents. | `commands`, `model`, `subagents` |

Les écritures vers DSH n'ont lieu que lors d'envois de messages, éditions de file, annulations, changements de modèle ou réponses aux demandes ; les vues Git, documents et sous-agents restent en lecture seule.

## Limitations

- **Quantité et taille** : Messages et commandes jusqu'à 100 000 caractères ; corps API de 256 Kio ; trames WebSocket de 64 Kio (fragmentées au-delà) ; cache de session de 512 Kio. Historique chargé par pages de 20 messages (30 pour l'état de travail, 100 par balayage de plan), fichiers Markdown jusqu'à 512 Kio et étapes Git jusqu'à 40 dépôts, 20 commits et 30 fichiers en attente. Jusqu'à 4 sessions suivies simultanément par connexion (30 flux inactifs, 200 au total) et 20 abonnements push.
- **Limites d'appels** : Aucun quota propre au plug-in, mais soumis aux sessions Cloudflare Tunnel/Access (24 h recommandées) et aux services push des navigateurs (Apple, Google, Mozilla, Microsoft). Les clés publiques Access sont actualisées au plus toutes les 30 s et expirent après 1 h.
- **Connexion et autorisations** : Nécessite un compte Cloudflare, un domaine lié et une connexion Access (`teamDomain`, `audience`, `allowedEmails`). Sans configuration Access, toute requête distante est refusée.
- **Fraîcheur des données** : Sessions, messages, files et approbations sont synchronisés en temps réel via WebSocket. Les étapes Git sont lues à la demande avec cache de 30 s (PR), 60 s (branche de base) et 10 s (dépôts).
- **Fonctions non prises en charge** : Pas d'envoi de pièces jointes ou images depuis le téléphone ; sous-agents en lecture seule ; aucun accès aux fichiers hors espace ou non Markdown ; pas de `git push`, `merge` ou déploiement direct ; pas de modification des réglages DSH. Sur iOS, nécessite iOS 16.4+ et l'ouverture depuis l'icône d'écran d'accueil Safari.
- **État du service** : DSH Desktop doit rester ouvert et connecté sur le Mac hôte. À revérifier après mise à jour de DSH ou `cloudflared`.
- **Coût** : Plug-in gratuit. L'accès distant nécessite un domaine personnel et un compte Cloudflare (offre gratuite ou payante).
- **Confidentialité et stockage** : Les échanges et le code restent sur le Mac ; le trafic distant passe uniquement par votre tunnel et Access Cloudflare. Configuration (`config.json`, `settings.json`), clés VAPID (`vapid.json`), abonnements (`subscriptions.json`) et `tunnel-token` sont stockés en mode `0600` (dossier `0700`) dans `~/.dsh/dsh-handheld/` (ou `$DSH_HOME/dsh-handheld/`). Les brouillons et préférences restent dans le navigateur du téléphone.
- **Région et langue** : Aucune restriction régionale. La fiche DSH gère 9 langues ; l'interface mobile et les notifications gèrent 10 langues (français, anglais, coréen, japonais, chinois simplifié et traditionnel, espagnol, allemand, russe, portugais).
- **Réseau** : Connexion internet requise sur le Mac et le téléphone pour l'accès distant, l'authentification Access et les notifications Web Push.

## Configuration et connexion

| Élément | Chemin / Valeur par défaut | Détails |
|---|---|---|
| Passerelle | `127.0.0.1:3090` (chemin `/h/`) | Passerelle HTTP et WebSocket locale uniquement |
| Dossier de données | `~/.dsh/dsh-handheld/` (`$DSH_HOME/dsh-handheld/`) | Stocke `config.json`, `settings.json`, `vapid.json`, `subscriptions.json`, `tunnel-token` |
| `scripts/configure.mjs` | `--origin`, `--team`, `--aud`, `--emails` | Assistant de configuration Cloudflare Tunnel et Access |

## Désactivation et désinstallation

- Couper uniquement l'accès distant : définissez `"tunnel": false` dans `~/.dsh/dsh-handheld/config.json` puis redémarrez DSH Desktop, ou supprimez le tunnel dans Cloudflare.
- Désactiver ou désinstaller : désactivez **Espace mobile** dans Plug-ins ou lancez `./install.sh --remove` ; supprimez `~/.dsh/dsh-handheld/` manuellement si inutile.
