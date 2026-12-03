# Analyse désactivée

DSH Desktop ajoute un identifiant d'appareil, un identifiant de compte, la version de l'app et des informations sur le système, le processeur et la mémoire aux événements de l'interface (lancement de l'app, bouton d'envoi, changement de modèle, clics sur les menus et les boutons de plug-ins, etc.) et les envoie au collecteur de DeepSeek. L'app n'offre aucun réglage pour l'arrêter. Ce plug-in désactive les deux lignes de configuration DSH qui s'en chargent.

Ceci n'est pas un plug-in officiel de DeepSeek.

## Mode d'emploi

1. L'installation du kit avec `./install.sh` ajoute ce plug-in et l'active.
2. Quittez complètement DSH (⌘Q) puis rouvrez-le. Les lignes de configuration sont résolues au démarrage.
3. Pour réactiver l'envoi, désactivez la carte **Analyse désactivée** dans l'écran des plug-ins et redémarrez DSH.

## Fonctionnalités

| Ligne désactivée | Ce qu'elle faisait |
|---|---|
| `product-analytics` (`@deepseek-ai/dsh-client-product-analytics`) | Collecte les événements de l'interface avec l'identifiant d'appareil, l'identifiant de compte, la version de l'app, le nom et la version du système, le modèle et le nombre de cœurs du processeur et la taille de la mémoire. Elle enregistre aussi une copie nettoyée de ce que vous tapez dans le champ d'installation de plug-ins. |
| `desktop-product-telemetry` (`@deepseek-ai/dsh-host-product-telemetry-otel`) | Regroupe les événements toutes les 30 secondes et les envoie à `https://dsh-otel-collector.deepseeksvc.com/v1/logs`. |

Dans la configuration par défaut de DSH, ces deux lignes ne sont actives que dans le profil `desktop`. Ce plug-in remplace seulement `disabled: true` sur les deux lignes et ne touche à aucune autre valeur. Tout le code d'interface de DSH qui les utilise gère déjà l'absence d'analyse : l'app reste identique.

## Limitations

- **Quantité et taille** : Désactive deux lignes de configuration DSH. N'ajoute ni fonction ni stockage.
- **Limites d'appels** : Sans objet. Le plug-in n'envoie aucune requête.
- **Connexion et autorisations** : Aucune. Les deux lignes ne sont actives que dans le profil `desktop`, les autres profils ne changent pas.
- **Fraîcheur des données** : L'envoi s'arrête après le redémarrage de DSH. Les données déjà envoyées restent sur les serveurs de DeepSeek et ce plug-in ne peut pas les effacer.
- **Fonctions non prises en charge** : L'envoi des journaux de session (`session-telemetry-otel`) n'est pas désactivé, car par défaut DSH n'envoie une conversation que lorsque vous soumettez vous-même un retour (`FEEDBACK_ONLY`). Les requêtes nécessaires au fonctionnement de DSH (appels au modèle, connexion au compte, vérification des mises à jour) restent inchangées. Les nouveaux envois des préversions de DSH 0.2.3 (comme les recommandations personnalisées) ne sont pas encore couverts.
- **État du service** : Aligné sur les noms de lignes de DSH 0.2.2-rc.5. Si une nouvelle version les renomme, le plug-in peut ne plus avoir d'effet. Les tests du kit comparent les noms au fichier d'origine.
- **Coût** : Gratuit.
- **Confidentialité et stockage** : Le plug-in n'enregistre et n'envoie rien.
- **Région et langue** : Aucune limite.
- **Réseau** : Non requis. Réduit les requêtes vers le collecteur.

## Désactivation et désinstallation

- Désactiver pour l'instant : désactivez **Analyse désactivée** dans l'écran des plug-ins et redémarrez DSH. L'analyse revient au réglage par défaut de DSH.
- Désinstaller : lancez `./install.sh --remove` ou supprimez-le dans l'écran des plug-ins.
