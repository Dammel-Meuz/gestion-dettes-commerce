# Comptes — gestion des dettes

Application gratuite en HTML, Tailwind et JavaScript pour gérer les clients, les dettes et les remboursements d'un petit commerce. Chaque commerce crée son espace avec son nom, son adresse e-mail et un mot de passe. Les données sont rattachées au compte connecté : un commerce ne voit pas les données des autres. Pour cette première version, un compte correspond à un commerce ; les comptes employés partagés ne sont pas encore prévus.

## Installation de Supabase

1. Crée un projet Supabase et ouvre son **SQL Editor**.
2. Copie le contenu de `schema.sql` dans l'éditeur et exécute-le une seule fois. Il crée les tables et les règles d'accès par utilisateur (RLS).
3. Dans les réglages API de ton projet, copie l'URL du projet et sa clé **publishable** (ou la clé `anon`).
4. Remplace les deux valeurs de `supabase-config.js` :

   ```js
   const SUPABASE_URL = 'https://ton-projet.supabase.co';
   const SUPABASE_PUBLISHABLE_KEY = 'ta-cle-publishable';
   ```

5. Ouvre le site publié. Choisis **Créer un compte gratuit**, indique le nom du commerce et confirme l'adresse e-mail si Supabase le demande.

Ne mets jamais la clé `secret` ou `service_role` dans le navigateur. La clé publishable est prévue pour l'application web ; les règles RLS dans `schema.sql` limitent chaque compte à ses propres données. Vérifie aussi dans Supabase que la confirmation d'e-mail est configurée comme tu le souhaites.

## Fichiers

- `index.html` : structure de la page et styles Tailwind ;
- `script.js` : affichage, authentification et opérations de lecture/écriture Supabase ;
- `supabase-config.js` : URL et clé publique de ton projet ;
- `schema.sql` : tables `clients`, `debts`, `payments` et règles de sécurité.

La devise est actuellement le FCFA. Modifie la fonction `money` dans `script.js` pour en afficher une autre.

## Publier sur GitHub Pages

Le workflow `.github/workflows/pages.yml` publie automatiquement le site après chaque envoi sur `main`. Active Pages dans **Settings > Pages > Build and deployment > Source: GitHub Actions**. Avec GitHub Free, le dépôt source doit être public. Ajoute ensuite l'adresse GitHub Pages du site dans Supabase **Auth > URL Configuration > Site URL** et **Redirect URLs** afin que les confirmations d'adresse e-mail reviennent vers l'application. Supabase utilise cette configuration pour rediriger les utilisateurs après confirmation. [Documentation Supabase sur les URL de redirection](https://supabase.com/docs/guides/auth/redirect-urls).

## À savoir

L'hébergement GitHub Pages et Supabase ont des offres gratuites avec des limites ; un projet Supabase gratuit peut être mis en pause s'il est inactif. Consulte les [tarifs actuels de Supabase](https://supabase.com/pricing) avant un usage important. L'application a besoin d'une connexion internet pour se connecter et lire ou enregistrer les données. Cette version n'inclut pas de facturation : les commerces utilisent le même service gratuitement.
