# Blocs de terminal

Affiche les blocs de code shell (`bash`, `sh`, `zsh`, `shell`, `fish`, `console`, `terminal`) dans le chat DSH comme une fenêtre de terminal sombre, ouvre le terminal à droite pour les exécuter en un clic et affiche la sortie en direct sous la carte.

Ceci n'est pas un plug-in officiel de DeepSeek.

## Mode d'emploi

1. Activez **Blocs de terminal** sur la page Plug-ins de DSH.
2. Lorsqu'un bloc shell apparaît dans une réponse, vérifiez la commande puis cliquez sur le bouton bleu Lire (`▶`) en haut à droite.
3. L'onglet terminal s'ouvre à droite, exécute la commande et **Écran d'exécution** suit la sortie et le temps écoulé (`En cours · N s`) sous la carte.
4. Cliquez sur Arrêter (`■`) pour envoyer `Ctrl+C`. Si des champs à remplir (`<name>`, `YOUR_API_KEY`, etc.) sont détectés, la commande est saisie sans valider (`En attente d'Entrée`) afin de l'éditer d'abord.

Exemples d'utilisation :

- Exécuter des commandes `bash` ou `zsh` sur une ou plusieurs lignes séquentiellement en un clic
- Déplier les blocs de plus de 14 lignes (`Tout afficher`), activer le retour à la ligne ou copier la commande
- Copier la sortie, réduire à un résumé de 2 lignes ou afficher le terminal depuis **Écran d'exécution**

## Fonctionnalités

| Action | Détails | Outils et contrôles |
|---|---|---|
| Carte terminal | Affiche `bash`, `sh`, `zsh`, `shell`, `fish`, `console`, `terminal` avec préfixe `$` (plie au-delà de 14 lignes). | Emplacement `conversation.chat.markdown.fence` |
| Exécution enchaînée | Retire les commentaires `#` et lignes vides, enchaîne avec `&&` et s'arrête en cas d'erreur. | Bouton Lire (`▶`) (`webTerminals`, `sidebarRight`) |
| Écran d'exécution en direct | Affiche les couleurs ANSI et URLs cliquables sous la carte avec compteur de lignes, copie, résumé 2 lignes et `Aller en bas`. | Panneau **Écran d'exécution** |
| Garde des champs à remplir | Détecte `<name>`, `YOUR_*`, `MY_*`, `REPLACE_ME`, `CHANGE_ME`, `your-*`, `=...` et insère sans lancer (`En attente d'Entrée`). | **Mettre dans le terminal** / Arrêter (`■`) |
| Contrôle et confirmation | Verrouille les autres cartes pendant l'exécution (`zsh`, `bash`, `fish`), marque **Exécuté** et confirme avant relance. | Bouton Arrêter (`■`) / Confirmation |
| Collage de blocs complexes | Colle en mode encadré les blocs `if`/`for` et here-doc (`<<EOF`) dans `zsh` et `fish` ; copie dans le presse-papiers ailleurs. | Bracketed paste / Copie |

Les commandes ne sont envoyées au terminal local DSH que lorsque vous cliquez sur le bouton.

## Limitations

- **Quantité et taille** : Plie les blocs dépassant 14 lignes (`FOLD_THRESHOLD: 14`). Le tampon de sortie conserve au plus 400 lignes et 4 096 colonnes (`MAX_COLS`), en coupant les plus anciennes.
- **Limites d'appels** : Sans objet. Aucun appel externe ; utilise uniquement les services locaux du terminal DSH.
- **Connexion et autorisations** : Aucun compte ni clé requis, mais exécute localement avec vos droits utilisateur dans le terminal.
- **Fraîcheur des données** : Sans objet. Diffuse la sortie en direct ; l'état **Exécuté** reste en mémoire et est réinitialisé au redémarrage de DSH.
- **Fonctions non prises en charge** : Les autres langages (Python, JSON) et scripts `#!` n'ont pas de bouton d'exécution. Les marqueurs de fin ne fonctionnent que sous `zsh`, `bash` et `fish`. Le collage automatique `if`/`for`/here-doc ne fonctionne que sous `zsh` et `fish` (copie ailleurs, par ex. `bash` 3.2 sur macOS). Les applications TUI plein écran doivent être vues dans le terminal de droite. Si une autre fenêtre ou un mobile détient l'entrée, la commande est copiée.
- **État du service** : Dépend de `conversation.chat.markdown.fence`, `sidebarRight`, `webTerminals` et d'un marqueur discret injecté dans les onglets ouverts par le plug-in (`zsh`, `bash`, `fish`) ; à revérifier après mise à jour de DSH.
- **Coût** : Gratuit.
- **Confidentialité et stockage** : N'envoie ni ne stocke rien hors mémoire. Supprime les caractères de contrôle hors `\n` et `\t` pour empêcher l'injection de séquences d'échappement.
- **Région et langue** : Sans restriction. Libellés, statuts et dialogues supportent les 9 langues de DSH.
- **Réseau** : Non requis (sauf si la commande exécutée y accède).

## Désactivation et désinstallation

- Désactiver : Coupez **Blocs de terminal** dans Plug-ins DSH pour retrouver l'affichage d'origine.
- Désinstaller : Exécutez `./install.sh --remove` ou supprimez depuis Plug-ins. Aucun fichier de configuration ne reste sur disque.
