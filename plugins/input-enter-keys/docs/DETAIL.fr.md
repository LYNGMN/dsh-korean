# Touche Entrée

Choisissez si la touche Entrée envoie le message ou insère un saut de ligne dans DSH Desktop, traite Entrée en une seule frappe lors de la saisie IME coréenne et conserve le texte après le curseur lors d'une sélection dans le menu `/` ou `@`. Repose uniquement sur les événements navigateur et `localStorage`, sans compte, clé ni internet.

Ceci n'est pas un plug-in officiel de DeepSeek.

## Mode d'emploi

1. Activez **Touche Entrée** dans Plug-ins DSH.
2. Allez dans **Paramètres → Général → Touche Entrée** et choisissez **Envoyer** (par défaut) ou **Nouvelle ligne**.
3. En saisie IME coréenne, une seule pression sur Entrée envoie (ou passe à la ligne).
4. En saisissant `/commande` ou `@mention` devant un texte existant puis en validant avec Tab ou Entrée, le texte suivant est conservé.

## Fonctionnalités

| Action | Détails | Réglage / Mécanisme |
|---|---|---|
| Bascule Envoyer / Nouvelle ligne | Ajoute **Touche Entrée** dans les paramètres généraux. | **Paramètres → Général → Touche Entrée** |
| Mise en file forcée | Pendant la génération, l'envoi normal passe toujours en file ; le guidage immédiat exige le raccourci dédié. | `Cmd+Entrée` (Envoyer) / `Shift+Cmd+Entrée` (Nouvelle ligne), `Ctrl` sous Windows |
| Blocage guidage à vide | Bloque `Cmd/Ctrl+Entrée` si le champ est vide pendant l'exécution (`stop`) pour éviter de lancer toute la file. | Garde `busyMode === 'stop'` |
| Entrée unique IME coréen | Mémorise Entrée pendant la composition coréenne, rejoue une touche 30 ms après `compositionend` et ignore les doublons (100 ms). | Contrôleur IME coréen |
| Protection du texte suivant | Enregistre le texte brut après le curseur avant Tab/Entrée, vérifie à 0, 80 et 300 ms et le restaure via `paste` synthétique. | Garde `TAIL_CHECKS_MS` |

Enregistre uniquement `dsh-enter-keys:enterKey` dans `localStorage` sans toucher aux journaux ni au serveur.

## Tableau des touches

| Touche | Envoyer (par défaut) | Nouvelle ligne |
|---|---|---|
| Entrée | Envoyer (occupé : **toujours en file**) | Nouvelle ligne |
| Shift+Entrée | Nouvelle ligne | Nouvelle ligne |
| Cmd+Entrée (Ctrl+Entrée sous Windows) | **Guider immédiatement** (bloqué si vide) | Envoyer (occupé : **toujours en file**, bloqué si vide) |
| Shift+Cmd+Entrée (Shift+Ctrl+Entrée sous Windows) | - | **Guider immédiatement** |

Lorsque le menu `/` ou `@` est ouvert, Entrée valide l'élément dans les deux modes.

## Limitations

- **Quantité et taille** : Stocke une seule valeur (`send` ou `newline`), sans limite de texte. La restauration après curseur ne traite que le texte brut.
- **Limites d'appels** : Sans objet. Aucun appel externe.
- **Connexion et autorisations** : Sans objet. Aucun compte ni clé requis.
- **Fraîcheur des données** : Sans objet. Aucune donnée externe ; synchronisé entre fenêtres DSH via l'événement `storage`.
- **Fonctions non prises en charge** : Les autres IME (japonais, chinois, etc.) conservent le comportement DSH d'origine. Pas de restauration lors d'un clic souris ni si des puces/citations (`contenteditable="false"`) suivent le curseur. Délai d'armement IME limité à 1 000 ms.
- **État du service** : S'appuie sur la capture d'événements dans `conversation.input.overlay` et un `paste` synthétique ; une mise à jour DSH modifiant le DOM ou le keymap peut nécessiter de le désactiver.
- **Coût** : Gratuit.
- **Confidentialité et stockage** : Aucune donnée envoyée à l'extérieur. Seul `dsh-enter-keys:enterKey` est stocké dans `localStorage`.
- **Région et langue** : Aucune restriction. L'interface suit les 9 langues de DSH ; le traitement IME cible la saisie coréenne.
- **Réseau** : Fonctionne hors ligne.

## Paramètres et stockage

- Clé : `dsh-enter-keys:enterKey` dans `localStorage` (défaut `send`, valeurs `send` | `newline`)
- Emplacement : **Paramètres → Général → Touche Entrée**

## Désactivation et désinstallation

- Désactiver : coupez **Touche Entrée** dans Plug-ins pour retrouver immédiatement le comportement d'origine.
- Désinstaller : `./install.sh --remove` ou via la page Plug-ins.
