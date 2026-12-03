# Arborescence des sous-agents

Affiche les sous-agents imbriqués sous leur session parente dans la barre latérale de DSH Desktop. Lit uniquement l'état local des sessions DSH sans compte, clé ni internet.

Ceci n'est pas un plug-in officiel de DeepSeek.

## Mode d'emploi

1. Activez **Arborescence des sous-agents** dans Plug-ins DSH.
2. Lancez ou ouvrez une session parente ayant des sous-agents.
3. Observez le compteur en fin de ligne parente et les lignes enfants affichées juste en dessous.
4. Cliquez sur une ligne enfant, ou survolez la ligne parente et cliquez dans la carte flottante pour ouvrir ce sous-agent.
5. Survolez la ligne parente et cliquez sur le chevron pour réduire ou développer les sous-agents.

## Fonctionnalités

| Action | Détails | Outils |
|---|---|---|
| Badge de fin de ligne | Affiche le nombre de sous-agents ; devient bleu si au moins un sous-agent est en cours. | Fin de ligne parente |
| Carte au survol | Affiche les sous-agents et leur état (En cours, Terminé, Arrêté, Inactif) et permet de les ouvrir. | Survol de la ligne parente |
| Lignes enfants | Affiche les sous-agents sous le parent avec traits de liaison, icône d'état et titre. | Sous la ligne parente |
| Réduire / développer | Affiche ou masque les lignes enfants d'une session parente. | Survol → bouton chevron |

Lecture seule pour la navigation : ne crée, n'arrête ni ne supprime aucune session.

## Limitations

- **Quantité et taille** : Met en cache en mémoire jusqu'à 200 sessions parentes. Aucune limite stricte par parent, mais de nombreux sous-agents allongent la barre latérale.
- **Limites d'appels** : Sans objet. Aucun appel externe ; rafraîchit les projections DSH au plus toutes les 5 secondes par session (immédiat au survol).
- **Connexion et autorisations** : Sans objet. Aucun compte, clé ni autorisation requise.
- **Fraîcheur des données** : Suit en direct la liste des sessions DSH. Les sessions jamais ouvertes peuvent charger leur catalogue en arrière-plan au premier affichage.
- **Fonctions non prises en charge** : Exclut les sous-agents en mode `external`. L'état réduit/développé reste en mémoire et revient à développé au redémarrage. Impossible de créer, arrêter, renommer ou supprimer des sous-agents depuis l'arbre.
- **État du service** : Le badge, la carte et le chevron utilisent les emplacements officiels DSH (`sidebar.session.row.trailing`, `sidebar.session.row.hover`, `sidebar.workspaces.session.row.action`) ; les lignes enfants s'insèrent directement après le nœud DOM de la ligne et peuvent disparaître si une mise à jour DSH modifie le DOM.
- **Coût** : Gratuit.
- **Confidentialité et stockage** : Aucun envoi externe ni écriture sur disque ; seul l'état en mémoire est conservé pendant l'exécution.
- **Région et langue** : Aucune restriction. Les libellés suivent la langue active de DSH (9 langues).
- **Réseau** : Fonctionne hors ligne.

## Paramètres

| Clé | Défaut | Signification |
|---|---|---|
| `nestedRows` | `true` | Passer à `false` pour masquer les lignes enfants et le bouton chevron, en ne gardant que le badge et la carte au survol. |

## Désactivation et désinstallation

- Désactiver : désactivez la carte dans Plug-ins.
- Désinstaller : `./install.sh --remove` ou **Supprimer** ; aucun dossier de données n'est laissé.
