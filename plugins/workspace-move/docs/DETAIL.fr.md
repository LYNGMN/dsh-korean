# Déplacer d'espace de travail

Déplace les conversations de la barre latérale DSH vers un autre espace de travail ou envoie les sessions inutiles à la Corbeille. Manipule uniquement les journaux locaux DSH sans compte, clé ni internet.

Ceci n'est pas un plug-in officiel de DeepSeek.

## Mode d'emploi

1. Activez **Déplacer d'espace de travail** dans Plug-ins DSH.
2. Ouvrez le menu **…** de la conversation à déplacer.
3. Choisissez **Déplacer vers l'espace de travail**.
4. Sélectionnez la destination et cliquez sur **Déplacer**.
5. Cliquez sur **Fermer** ou **Annuler** pour revenir en arrière.
6. Pour la conversation actuellement ouverte, choisissez **Redémarrer et déplacer** puis quittez et relancez DSH ; elle garde le même ID de session.

Vous pouvez aussi **glisser-déposer** une conversation sur un autre espace de travail dans la barre latérale.

## Fonctionnalités

| Action | Détails | Outils |
|---|---|---|
| Déplacer maintenant | Déplace une conversation fermée avec son ID, titre et historique. | Menu `…` → **Déplacer vers l'espace de travail** → **Déplacer** |
| Redémarrer et déplacer | Planifie le déplacement de la session ouverte au prochain démarrage avec badge de destination. | Confirmation → **Redémarrer et déplacer** |
| Annuler la planification | Annule le déplacement prévu sans modifier la session. | Confirmation → **Annuler la planification** |
| Glisser-déposer | Déposez une conversation sur un autre espace de travail. | Barre latérale |
| Rétablir | Ramène la conversation déplacée dans son espace d'origine. | Résultat → **Rétablir** |
| Supprimer la session | Envoie le journal à la Corbeille et le retire de la liste. | Menu `…` → **Supprimer la session** |

## Limitations

- **Quantité et taille** : Une session à la fois, jusqu'à 16 Mio compressés par défaut (`maxArtifactBytes` 16777216 octets).
- **Limites d'appels** : Sans objet. Aucun appel externe.
- **Connexion et autorisations** : Sans objet. Aucun compte ni clé ; passe uniquement par `/api/workspace-move`.
- **Fraîcheur des données** : Sans objet. Travaille sur les journaux locaux ; le déplacement planifié s'applique au redémarrage.
- **Fonctions non prises en charge** : Les sessions ouvertes exigent **Redémarrer et déplacer**. Pas de déplacement pour les sous-agents, dossiers absents ou sessions ouvertes dans une autre fenêtre, ni en lot.
- **État du service** : Met à jour en-têtes et listes faute d'option native ; à revérifier après mise à jour DSH.
- **Coût** : Gratuit.
- **Confidentialité et stockage** : Aucun envoi externe. Conserve jusqu'à 5 sauvegardes dans `~/.dsh/dsh-workspace-move/backups/` et envoie les suppressions vers `~/.Trash`.
- **Région et langue** : Aucune restriction. Les menus et fenêtres suivent la langue active de DSH.
- **Réseau** : Fonctionne hors ligne.

## Désactivation et désinstallation

- Désactiver : désactivez la carte dans Plug-ins.
- Désinstaller : `./install.sh --remove` ou **Supprimer** ; supprimez `~/.dsh/dsh-workspace-move/` manuellement si besoin.
