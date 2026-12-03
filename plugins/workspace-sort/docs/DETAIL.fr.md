# Tri de l’espace de travail

Définit un critère et un sens de tri distincts pour chaque espace de travail dans la barre latérale DSH. Exploite uniquement la liste locale des sessions et leurs dates de création sans compte, clé ni internet.

Ceci n'est pas un plug-in officiel de DeepSeek.

## Mode d'emploi

1. Activez **Tri de l’espace de travail** dans Plug-ins DSH.
2. Ouvrez le menu **…** (ou clic droit) d'un espace de travail dans la barre latérale.
3. Survolez **Trier par** et choisissez un critère (**Dernière mise à jour**, **Date de création**, **Nom**, **Ordre personnalisé**).
4. Choisissez si besoin **Décroissant** ou **Croissant** en bas du sous-menu (dates décroissantes et noms croissants par défaut ; désactivé en ordre personnalisé).
5. Une coche indique le mode actif, appliqué immédiatement uniquement à ce dossier.

## Fonctionnalités

| Action | Détails | Outils |
|---|---|---|
| Dernière mise à jour | Trie les sessions selon la dernière activité (`updatedAt`). | Menu espace → **Trier par** → **Dernière mise à jour** |
| Date de création | Trie selon la date de création (`createdAt`). | Menu espace → **Trier par** → **Date de création** |
| Nom | Trie naturellement les titres (hangul avant latin, nombres par valeur). | Menu espace → **Trier par** → **Nom** |
| Ordre personnalisé | Désactive le tri automatique et garde le glisser-déposer manuel. | Menu espace → **Trier par** → **Ordre personnalisé** |
| Changer le sens | Bascule entre **Décroissant** et **Croissant**. | **Trier par** → **Décroissant** / **Croissant** |
| Maintien automatique | Réapplique le tri lors des changements et repasse en ordre personnalisé si vous déplacez une session à la main. | Automatique |

Ne modifie que l'ordre d'affichage (`setSessionOrder`) du dossier choisi et les préférences locales du navigateur, sans altérer les journaux ni les autres dossiers.

## Limitations

- **Quantité et taille** : Aucune limite de sessions. Conserve les sessions épinglées en haut et archivées en bas ; celles sans titre ou date vont en fin de groupe.
- **Limites d'appels** : Sans objet. Aucun service externe ; interroge uniquement `GET /api/workspace-sort/created` en local pour **Date de création**.
- **Connexion et autorisations** : Sans objet. Aucun compte ni clé requis.
- **Fraîcheur des données** : Retries en direct à chaque évolution de liste. **Date de création** lit `createdAt` depuis les en-têtes locaux et se désactive en cas d'échec.
- **Fonctions non prises en charge** : Ne trie pas les dossiers eux-mêmes ni le filtre global de DSH. Les blocs épinglés et archivés restent séparés.
- **État du service** : S'appuie sur le store interne de `sidebar.workspaces` plutôt qu'une API publique. En cas de changement DSH, le menu se masque sans rien altérer.
- **Coût** : Gratuit.
- **Confidentialité et stockage** : Aucun envoi externe. La route locale renvoie uniquement `{ sessionId: createdAtMs }`. Les réglages sont stockés dans `localStorage` (`lyngmn.dsh-workspace-sort.v2`).
- **Région et langue** : Aucune restriction. Les libellés suivent la langue DSH (9 langues) et le tri par **Nom** utilise `Intl.Collator('ko', { numeric: true })`.
- **Réseau** : Fonctionne hors ligne.

## Désactivation et désinstallation

- Désactiver : désactivez la carte dans Plug-ins ; l'ordre existant reste en place sans tri automatique.
- Désinstaller : `./install.sh --remove` ou **Supprimer** ; supprimez la clé `lyngmn.dsh-workspace-sort.v2` si nécessaire.
