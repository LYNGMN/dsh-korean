# Markdown

Améliore l'affichage et l'ergonomie Markdown dans les réponses du chat et les aperçus de la barre latérale droite grâce à six outils intégrés. Tout fonctionne localement sur votre appareil sans serveur externe, compte ni clé API.

Ceci n'est pas un plug-in officiel de DeepSeek.

## Mode d'emploi

1. Activez **Markdown** sur la page Plug-ins de DSH.
2. Sous **Fonctionnalités** dans la fiche du plug-in, activez ou désactivez séparément l'aperçu des notes, les diagrammes, les liens de chemin, l'aperçu des blocs Markdown et les boutons de défilement (prise en compte immédiate sans redémarrage).
3. Utilisez-le directement sur les notes de bas de page, les blocs ```` ```mermaid ```` / ```` ```mmd ```` ou ```` ```markdown ```` / ```` ```md ```` dans le chat et dans l'en-tête des aperçus de fichiers à droite.

Exemples d'utilisation :

- Survoler un numéro de note pour en voir le contenu et cliquer pour naviguer entre le texte et la note
- Basculer un bloc ```` ```mermaid ```` entre diagramme et source, zoomer en plein écran ou exporter en SVG/PNG/`.mmd`
- Utiliser les boutons Mode lecture (œil), Copier tout le fichier ou Télécharger dans l'en-tête d'aperçu à droite

## Fonctionnalités

| Action | Détails | Outils et options |
|---|---|---|
| Aperçu des notes de bas de page | Affiche une infobulle au survol/focus et navigue entre citation et note. | Option `footnote` (activée par défaut) |
| Diagrammes | Dessine les blocs ```` ```mermaid ```` / ```` ```mmd ```` aux couleurs DSH avec vue source, copie, zoom plein écran et export SVG/PNG/`.mmd`. | Option `mermaid` (activée par défaut) |
| Liens de chemin | Transforme les chemins absolus existants en code en ligne dans l'aperçu Markdown en liens cliquables (nouvel onglet ou affichage Finder via `↗`). | Option `pathLinks` (activée par défaut) |
| Aperçu des blocs Markdown | Affiche les blocs ```` ```markdown ```` / ```` ```md ```` en cartes mises en forme avec vue source, copie et enregistrement `.md`. | Option `markdownCard` (activée par défaut) |
| Boutons de défilement | Affiche des boutons flottants haut/bas sur les vues `/plan`, documents Markdown et fichiers texte/code. | Option `scrollNav` (`Désactivé` · `Au défilement` · `Toujours`, défaut `Au défilement`) |
| Outils de document et fichier | Ajoute Tout copier / Télécharger aux aperçus `/plan` et Mode lecture, Copier tout le fichier et Télécharger aux en-têtes texte/Markdown/code/CSV/TSV/HTML. Un clic sur le chemin dans l'en-tête de l'aperçu ou de la liste de fichiers (ou Entrée) copie le chemin complet. | Toujours actif |

Ce plug-in est uniquement destiné à l'affichage et à l'exportation ; il ne modifie jamais les fichiers de l'espace de travail ni l'historique.

## Limitations

- **Quantité et taille** : Les diagrammes Mermaid sont limités à 50 000 caractères (`MAX_TEXT`), 500 arêtes (`MAX_EDGES`) et un cache de 60 rendus. Les liens de chemin traitent les chemins de 4 à 1 024 caractères (`MAX_PATH`) avec un cache de 500 vérifications. Les noms `.md` issus d'un titre sont plafonnés à 60 caractères. Les boutons de défilement s'activent au-delà de 160 px de défilement et masquent le bouton du bord à moins de 80 px du haut ou du bas.
- **Limites d'appels** : Sans objet. Aucun appel réseau externe ; tout est rendu localement dans le navigateur.
- **Connexion et autorisations** : Aucun compte ni clé requis. La copie et le téléchargement complets utilisent le service `remote.workspaceFiles.readBytes` de DSH.
- **Fraîcheur des données** : Sans objet. Lit directement le chat ouvert, les aperçus et les fichiers actuels.
- **Fonctions non prises en charge** : Les classeurs binaires comme `.xlsx` ne reçoivent pas de boutons d'en-tête. Le bouton Mode lecture (œil) ne s'applique qu'aux visionneuses texte et Markdown et son état par onglet reste en mémoire uniquement. Les cartes Markdown n'autorisent que les liens `http://`, `https://` et `mailto:` sans exécuter de HTML via `innerHTML`.
- **État du service** : Dépend des points d'extension DSH (`conversation.chat.markdown.fence`, `sidebar.right.tab.document.action`) et de la structure DOM ; à revérifier après mise à jour de DSH.
- **Coût** : Gratuit. Embarque Mermaid localement sans service payant.
- **Confidentialité et stockage** : N'envoie rien à l'extérieur. Enregistre uniquement les cinq options dans `localStorage` (`dsh-markdown:options`) ; l'état du mode lecture reste en mémoire.
- **Région et langue** : Sans restriction géographique. Options, boutons et messages prennent en charge les 9 langues de DSH.
- **Réseau** : Non requis. Fonctionne entièrement hors ligne.

## Paramètres

Réglables sous **Fonctionnalités** dans la fiche du plug-in (clé `localStorage` : `dsh-markdown:options`) :

| Clé | Défaut | Signification |
|---|---|---|
| `footnote` | `true` | Aperçu des notes au survol et navigation |
| `mermaid` | `true` | Rendu des diagrammes Mermaid/mmd |
| `pathLinks` | `true` | Liens cliquables sur les chemins absolus |
| `markdownCard` | `true` | Rendu en cartes des blocs markdown/md |
| `scrollNav` | `'auto'` | Boutons de défilement (`'off'`, `'auto'`, `'always'`) |

## Désactivation et désinstallation

- Désactiver : Coupez chaque fonction sur la page du plug-in ou désactivez **Markdown** dans Plug-ins DSH.
- Désinstaller : Exécutez `./install.sh --remove` ou supprimez depuis Plug-ins. Seule la clé `dsh-markdown:options` dans `localStorage` subsiste.
