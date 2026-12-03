# Pack de langue coréenne

Ajoute le coréen (`ko`) dans DeepSeek Harness (DSH) sous Paramètres → Général → Langue et intègre un sélecteur de polices pour le texte, le code et le terminal. Utilise uniquement les API officielles de langue et de thème de DSH sans modifier l'application, sans compte, clé ni internet.

Ceci n'est pas un plug-in officiel de DeepSeek.

## Mode d'emploi

1. Activez **Pack de langue coréenne** dans Plug-ins DSH.
2. Sous **Paramètres → Général → Langue**, sélectionnez le coréen ; la fenêtre se recharge automatiquement pour l'appliquer.
3. Sous **Paramètres → Général**, sous la taille de police, choisissez parmi les polices installées dans **Choisir la police du texte**, **Choisir la police du code** et **Choisir la police du terminal**.

## Fonctionnalités

| Action | Détails | API / Emplacement |
|---|---|---|
| Dictionnaire coréen | Enregistre la langue `ko` et les dictionnaires basés sur DSH `0.2.2-rc.5` (macOS). | `ctx.locale.addLanguage`, `ctx.locale.register` |
| Cartes de plug-ins intégrés | Enveloppe `locale.resolveText` pour traduire en coréen les cartes intégrées sans entrée `ko`. | `packages/ko.json` |
| Rechargement automatique | Recharge la fenêtre `250 ms` après changement de langue dans les paramètres. | `reloadOnLocaleChange` |
| Sélecteur de polices | Détecte sur `canvas` les polices candidates installées (11 texte, 29 code/terminal). | **Paramètres → Général** (`order: 12`) |
| Polices recommandées | Au premier démarrage sur réglage par défaut, applique une fois `Pretendard`, `D2Coding` ou `IBM Plex Mono` si installées. | `applyRecommended` |
| Secours monospace coréen | Ajoute `D2Coding, NanumGothicCoding` après les 24 polices de code latines pour aligner le coréen dans le code. | `CODE_FONTS` |
| Sections de détail | Affiche **DSH Korean** et **Créateur** sur les fiches `@dsh-korean/*` et préserve les retours à la ligne. | `plugins.detail.section`, `DETAIL_BREAKS` |

Les dictionnaires restent en mémoire et les polices choisies sont enregistrées dans les réglages de thème DSH (`ctx.theme.setFontFamily`).

## Éléments non traduits

- Barre de menus macOS, menu de la zone de notification, fenêtres de mise à jour et d'accueil (processus principal)
- Erreurs brutes du serveur (Host) et descriptions d'outils
- Identifiants internes (`ui-chat`, `agent-loop`), plug-ins tiers, index du marché et sortie CLI `dsh`

## Limitations

- **Quantité et taille** : Vérifie 11 polices texte et 29 polices code/terminal (5 coréennes à chasse fixe + 24 latines) et n'affiche que celles installées. Dictionnaires basés sur DSH `0.2.2-rc.5` (macOS).
- **Limites d'appels** : Sans objet. Aucun service externe ; utilise uniquement `locale`, `theme` et `slots`.
- **Connexion et autorisations** : Sans objet. Aucun compte ni clé ; détection locale par largeur sur `canvas` (`72 px`).
- **Fraîcheur des données** : Basé sur DSH `0.2.2-rc.5` (macOS). Les nouveaux libellés des versions suivantes restent en anglais jusqu'à mise à jour. Les polices installées sont re-détectées à chaque ouverture des Paramètres.
- **Fonctions non prises en charge** : Ne traduit pas le processus principal macOS, les erreurs/outils Host bruts, les plug-ins tiers sans dictionnaire `ko`, l'index du marché ni la CLI `dsh`. Aucun fichier de police n'est fourni ; installez-les séparément.
- **État du service** : Repose sur l'API plug-in DSH sans altérer les fichiers de l'application. Des changements d'API (`locale.resolveText` ou thème) peuvent affecter des fonctions annexes tout en préservant les dictionnaires.
- **Coût** : Gratuit.
- **Confidentialité et stockage** : Aucun envoi externe. Polices conservées dans les réglages DSH ; état des recommandations dans `localStorage` (`dsh-korean:font-picker:recommended`) et délai de rechargement (`3 000 ms`) dans `sessionStorage` (`dsh-korean:locale-reload-at`).
- **Région et langue** : Aucune restriction. Ajoute le coréen (`ko`) ; le sélecteur gère les 9 langues DSH et la section créateur 10 langues dont le chinois traditionnel.
- **Réseau** : Fonctionne hors ligne.

## Désactivation et désinstallation

- Désactiver : désactivez **Pack de langue coréenne** dans Plug-ins ; DSH revient à la langue du navigateur/OS en conservant les polices choisies.
- Désinstaller : `./install.sh --remove` ou depuis la page Plug-ins.
