# Vue du plan

Ajoute un onglet **Plan** aux vues de conversation DSH Desktop ainsi qu'une pastille de progression en en-tête pour réunir tâches et plans `/plan` sur un même écran. Lit uniquement les événements locaux de session DSH sans compte ni clé.

Ceci n'est pas un plug-in officiel de DeepSeek.

## Mode d'emploi

1. Activez **Vue du plan** dans Plug-ins DSH.
2. Ouvrez une session et sélectionnez l'onglet **Plan** (ou via le menu **…**).
3. Dès qu'une liste de tâches existe, la pastille `2/4` apparaît en haut à droite ; cliquez dessus pour le panneau rapide.
4. Si l'agent s'arrête avec des tâches restantes, cliquez sur **Continuer** (s'il y a un brouillon, le texte est ajouté après sans écraser ni envoyer).
5. Sur chaque plan soumis, utilisez **Voir dans le chat**, **Tout copier** ou **Télécharger**.

## Fonctionnalités

| Action | Détails | Outils |
|---|---|---|
| Suivi des tâches | Barre de progression, temps écoulé, heures début/fin et **Voir dans le flux d'exécution**. Conserve la liste d'un tour à l'autre et archive les précédents sous **Tâches passées**. | Onglet **Plan** → **Tâches** / **Tâches passées** |
| Pastille d'en-tête | Affiche `terminées/total` et un point de pause dans l'en-tête du chat. | Pastille en en-tête |
| Continuer | Demande de reprendre les tâches restantes (jusqu'à 5 nommées) après arrêt ou erreur. | Bouton **Continuer** |
| Plans soumis | Affiche les documents `/plan` (`exit_plan_mode`) du plus récent au plus ancien et coche les étapes correspondantes. | Onglet **Plan** → **Plans soumis** |
| Aller, copier, télécharger | Revient au message du chat, copie le Markdown brut ou télécharge en `.md` UTF-8. | **Voir dans le chat** / **Tout copier** / **Télécharger** |
| Boutons de défilement | Boutons haut/bas flottants au-delà de 160px de défilement, selon `dsh-markdown:options`. | Boutons flottants |

Lecture seule sur vos fichiers ; agit uniquement sur le champ de saisie, le presse-papiers ou le téléchargement lors d'un clic explicite.

## Limitations

- **Quantité et taille** : **Continuer** nomme au plus 5 tâches restantes (`+N autres` au-delà). Le nom du fichier `.md` téléchargé est limité à 60 caractères (`plan.md` par défaut).
- **Limites d'appels** : Sans objet. Aucun appel externe ; suit uniquement les événements DSH locaux.
- **Connexion et autorisations** : Sans objet. Aucun compte ni clé requis.
- **Fraîcheur des données** : Mise à jour en direct via `todo/write` et `exit_plan_mode`, avec minuterie chaque seconde pendant l'exécution.
- **Fonctions non prises en charge** : **Continuer** est masqué pour les sous-agents ou pendant l'exécution/envoi. Le cochage auto exige des lignes quasi identiques et reste absent sans `todo_write` ultérieur. Aucune édition directe des plans ou tâches dans l'onglet.
- **État du service** : Utilise les emplacements officiels (`conversation.view`, `conversation.session.header.utilities`) et lit `todo/write`, `exit_plan_mode` et `dsh-markdown:options` ; à revérifier après mise à jour DSH.
- **Coût** : Gratuit.
- **Confidentialité et stockage** : Aucun envoi externe ni dossier de données créé. Lit `dsh-markdown:options` dans `localStorage` et n'écrit sur disque qu'au clic sur **Télécharger**.
- **Région et langue** : Aucune restriction. Libellés, heures et relances suivent la langue active de DSH (9 langues).
- **Réseau** : Consultation, copie et téléchargement hors ligne ; envoyer **Continuer** requiert la connexion chat habituelle.

## Désactivation et désinstallation

- Désactiver : désactivez la carte dans Plug-ins ; les conversations et plans restent intacts.
- Désinstaller : `./install.sh --remove` ou **Supprimer** ; aucun dossier de données n'est conservé.
