# Zangora

Le magasin de repas en ligne : le client rentre chercher quoi manger et
commande chez les restaurants près de lui, au Burkina Faso, en Côte d'Ivoire
et au Togo. Prix en FCFA, retrait ou livraison, aucune application à
installer. Le QR code n'est qu'un petit raccourci en plus pour les tables.

**Tous les goûts, les meilleurs prix.**

Gratuit pour les restaurants jusqu'au 31 mars 2027 (offre Essentiel),
puis Essentiel 2 000, Choice 4 000, Premium 7 000 FCFA/mois.

Ce dépôt contient le vrai code de Zangora : un site simple, sans étape de
construction, qui s'ouvre directement dans Chrome. Les comptes, les
restaurants, les plats et les commandes vivent dans Supabase (gratuit).
La connexion Google est la vraie connexion Google.

## Ce qu'il y a dans le dépôt

- `index.html`, `styles.css`, `app.js` : l'application complète.
- `config.js` : les réglages à remplir (voir étape 2).
- `config.example.js` : le modèle de `config.js`.
- `supabase/schema.sql` : les tables et la sécurité de la base de données.

## Étape 1 — Créer le projet Supabase (gratuit)

1. Va sur https://supabase.com et connecte-toi avec ton compte Google.
2. **New project** : nom `zangora`, choisis un mot de passe de base de
   données et garde-le en lieu sûr, région la plus proche (Europe).
3. Attends la fin de la création (1 à 2 minutes).
4. Menu de gauche : **SQL Editor** → **New query**.
5. Ouvre le fichier `supabase/schema.sql` de ce dépôt, copie tout,
   colle-le dans l'éditeur. Avant de lancer, remplace dans le fichier
   `REMPLACE-PAR-TON-EMAIL@gmail.com` par ton adresse Gmail (celle du
   patron de Zangora). Puis appuie sur **Run**.
6. Menu de gauche : **Project Settings** (la roue) → **API**.
   Note deux valeurs : **Project URL** et la clé **anon public**.

## Étape 2 — Remplir config.js

Ouvre `config.js` et remplis :

```js
window.ZANGORA_CONFIG = {
  SUPABASE_URL: "https://ton-projet.supabase.co",
  SUPABASE_ANON_KEY: "ta-clé-anon-publique",
  ADMIN_EMAIL: "ton-email@gmail.com"
};
```

La clé **anon** est publique, c'est normal : la sécurité vient des règles
du schéma SQL. Ne mets **jamais** la clé **service_role** dans ce dépôt,
elle donne tous les droits.

Pousse ensuite le changement sur GitHub (le site se mettra à jour tout seul
après l'étape 4).

## Étape 3 — Activer la vraie connexion Google

1. Va sur https://console.cloud.google.com avec ton compte Google.
2. Crée un projet nommé `Zangora`.
3. Menu **APIs & Services** → **OAuth consent screen** :
   type **External**, nom de l'application `Zangora`, ton email de support.
   Enregistre, puis **Publish app** quand c'est proposé.
4. Menu **APIs & Services** → **Credentials** → **Create credentials** →
   **OAuth client ID** → type **Web application**.
5. Dans **Authorized redirect URIs**, ajoute l'adresse de retour Supabase :
   `https://ton-projet.supabase.co/auth/v1/callback`
   (remplace `ton-projet` par celui de ton Project URL).
6. Copie le **Client ID** et le **Client secret** affichés.
7. Retourne dans Supabase : **Authentication** → **Providers** → **Google** :
   active-le, colle le Client ID et le Client secret, enregistre.
8. Toujours dans Supabase : **Authentication** → **URL Configuration** :
   - **Site URL** : l'adresse de ton site (étape 4, ex. `https://zangora.pages.dev`)
   - **Redirect URLs** : ajoute la même adresse, plus `http://localhost:8000`
     si tu testes sur un ordinateur.

La connexion Google est gratuite. Aucun mot de passe Google n'est jamais
demandé dans Zangora : Google affiche sa propre page officielle.

## Étape 4 — Publier gratuitement sur Cloudflare Pages

1. Va sur https://dash.cloudflare.com et connecte-toi (ou crée un compte gratuit).
2. **Workers & Pages** → **Create** → onglet **Pages** →
   **Connect to Git**.
3. Autorise Cloudflare à voir ton GitHub, choisis le dépôt **Zangora**.
4. Réglages de construction : laisse tout vide.
   - Framework preset : **None**
   - Build command : *(vide)*
   - Build output directory : `/` (ou vide selon l'écran)
5. **Save and Deploy**. Après une minute, ton site est en ligne sur une
   adresse du type `https://zangora.pages.dev`.
6. Mets cette adresse dans Supabase (étape 3, point 8) si ce n'est pas fait.

Le lien s'ouvre directement dans Chrome, pour tout le monde, sans Muse.
Chaque changement poussé sur GitHub republie le site automatiquement.

Plus tard, quand tu pourras payer le domaine **zangora.app**, on le branchera
dans Cloudflare Pages → **Custom domains**, sans refaire le site.

## Étape 5 — Tester comme un vrai client

1. Ouvre l'adresse du site sur un autre téléphone.
2. Compte → Je suis un restaurant → S'inscrire → Continuer avec Google.
3. Crée ton restaurant, ajoute ta photo avec le bouton +, publie un plat.
4. Section QR code : imprime ou partage ton affiche, scanne-la avec un
   autre téléphone : ta boutique s'ouvre.
5. Passe une commande test depuis l'autre téléphone : tous les
   restaurants reçoivent les commandes directement dans Zangora, même
   en Essentiel gratuit. Écoute la cloche des nouvelles commandes.
6. Sur ton téléphone restaurant, appuie sur la grande alerte ou sur
   « Commandes à traiter » : tu arrives directement sur la commande.
   Gros bouton selon le mode du client, comme AliExpress.
   Retrait : Confirmer la commande, puis C'est prêt à récupérer,
   puis Le client a récupéré. Livraison : Confirmer la commande,
   puis Envoyer en livraison, puis Marquer comme livrée.
   La préparation n'est jamais obligatoire (bouton secondaire
   « Je prépare d'abord », seulement pour les plats à cuisiner) :
   une boisson déjà prête passe directement à l'étape suivante.
   Côté client, quand c'est prêt ou livré, bouton
   « Confirmer la réception » dans le suivi.
7. Sur l'autre téléphone, appuie sur « Suivre ma commande ». Sur un
   troisième téléphone, Mes commandes → Retrouver une commande :
   code par exemple ZG-AB12 et numéro local par exemple 70 00 00 00,
   sans +226, ça doit retrouver la commande.

## Livraison : prix du restaurant, position, itinéraire

La livraison n'est pas gratuite automatiquement : chaque restaurant
fixe son prix dans **Mon restaurant → Livraison** (activer/désactiver,
prix en FCFA avec boutons rapides 500 / 1 000 / 1 500 ou 0 pour
gratuite, quartiers livrés en texte libre). Aucun SQL à exécuter :
le prix vit dans `restaurants.delivery_fee`, l'activation dans
`delivery_enabled`, les quartiers dans la description existante.

Côté client, dans le panier et avant de confirmer : **Récupérer
moi-même 0 FCFA** ou **Livraison + prix du restaurant**, total
recalculé immédiatement. Pas d'accord avec le prix de livraison ?
Le client appuie sur Récupérer moi-même et la livraison disparaît
du total. En livraison, adresse écrite obligatoire (quartier +
repère) et bouton **Partager ma position** optionnel : le lien
Google Maps part dans l'adresse de la commande. Côté restaurant,
dans Commandes du jour, bouton **🧭 Itinéraire** vers le client,
Appeler, WhatsApp, et total à recevoir = produits + livraison,
payé à la réception. Zangora ne prend rien sur la livraison.

## Paiement : à la réception ou Mobile Money direct

Deux façons de payer, toujours directement au restaurant, sans argent
qui passe par Zangora. **Payer à la réception** : espèces au comptoir
en retrait, ou au livreur en livraison, et le livreur remet l'argent
au restaurant. **Payer maintenant par Mobile Money** : le restaurant
règle ses numéros de réception Orange Money, Moov Money et/ou Wave
dans **Mon restaurant → Paiement** (nom du titulaire optionnel, jamais
de code secret). À la confirmation, le client choisit, copie le numéro,
envoie le montant exact produits + livraison, écrit le code de l'envoi
ou son numéro d'expéditeur, puis confirme. La commande arrive avec la
mention « paiement Mobile Money à vérifier » et la référence ; le
restaurant vérifie son Mobile Money et appuie sur **✓ Paiement reçu**
avant de préparer ou d'envoyer en livraison, avec un avertissement si
le paiement n'est pas encore confirmé. Sans numéro réglé, seul le
paiement à la réception est proposé. Aucun SQL à exécuter : les numéros
vivent dans la description existante avec un marqueur, comme les
quartiers livrés, et le mode de paiement dans la note de la commande.
Plus tard, quand Zangora sera grand, paiement intégré officiel
Orange / Moov / Wave.

## Suivi tolérant (une fois, dans Supabase)

Le site essaie déjà les variantes du numéro, donc le suivi marche
sans cette étape. Pour rendre aussi la base tolérante : Supabase →
**SQL Editor** → **New query**, colle tout le fichier
`supabase/suivi.sql`, puis **Run**. On peut le relancer sans danger.

## Bon à savoir

- Sans restaurant inscrit, l'accueil dit honnêtement « Les premiers
  restaurants arrivent bientôt ». Il n'y a aucun restaurant inventé.
- Les coupons et bonus sont visibles mais ne fonctionnent pas encore :
  Zangora ne rembourse aucune réduction. Seuls les prix barrés décidés
  par le restaurant lui-même sont de vraies promotions.
- Le client paie directement le restaurant. Zangora ne touche pas
  l'argent des commandes.
- Le tableau administrateur n'apparaît que pour l'email écrit dans
  `ADMIN_EMAIL` (et dans la fonction `is_admin()` du schéma SQL).
- Pour tester en local : `python3 -m http.server 8000` dans ce dossier,
  puis http://localhost:8000.
