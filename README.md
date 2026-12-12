# Comptes — gestion des dettes

Application en HTML, Tailwind et JavaScript pour gérer les clients, les dettes et les remboursements d'un petit commerce. Les données sont stockées dans Supabase et associées au compte connecté.

## Installation de Supabase

1. Crée un projet Supabase et ouvre son **SQL Editor**.
2. Copie le contenu de `schema.sql` dans l'éditeur et exécute-le une seule fois. Il crée les tables et les règles d'accès par utilisateur (RLS).
3. Dans les réglages API de ton projet, copie l'URL du projet et sa clé **publishable** (ou la clé `anon`).
4. Remplace les deux valeurs de `supabase-config.js` :

   ```js
   const SUPABASE_URL = 'https://ton-projet.supabase.co';
   const SUPABASE_PUBLISHABLE_KEY = 'ta-cle-publishable';
   ```

5. Ouvre `index.html` avec une connexion internet. Crée un compte dans l'application, puis connecte-toi.

Ne mets jamais la clé `secret` ou `service_role` dans le navigateur. La clé publishable est prévue pour l'application web ; les règles RLS dans `schema.sql` limitent chaque compte à ses propres données. Vérifie aussi dans Supabase que la confirmation d'e-mail est configurée comme tu le souhaites.

## Fichiers

- `index.html` : structure de la page et styles Tailwind ;
- `script.js` : affichage, authentification et opérations de lecture/écriture Supabase ;
- `supabase-config.js` : URL et clé publique de ton projet ;
- `schema.sql` : tables `clients`, `debts`, `payments` et règles de sécurité.

La devise est actuellement le FCFA. Modifie la fonction `money` dans `script.js` pour en afficher une autre.

## Publier sur GitHub Pages

Le workflow `.github/workflows/pages.yml` publiera automatiquement le site après chaque envoi sur la branche `main`. Dans GitHub, active Pages avec **Settings > Pages > Build and deployment > Source: GitHub Actions**. Avec un compte GitHub Free, le dépôt source doit être public pour utiliser Pages. Après publication, ajoute l'adresse du site dans Supabase Auth > URL Configuration > Redirect URLs pour que les liens de confirmation de compte reviennent vers l'application.

## À savoir

Supabase propose un plan gratuit, avec des limites et une mise en pause possible des projets inactifs. Consulte les [tarifs actuels](https://supabase.com/pricing) avant un usage important. L'application a besoin d'une connexion internet pour se connecter et lire ou enregistrer les données.
