# Gestion Stock & Caisse — Multi-entreprises

Application de gestion de stock, caisse et équipe, **multi-entreprises**, pour commerces et boutiques.
Stack : **React + Vite + Tailwind + Supabase (PostgreSQL + Auth + Storage) + React Router + Recharts + jsPDF + SheetJS (xlsx)**.

## Ce qui est déjà implémenté

- **Multi-entreprises** : chaque employeur crée sa propre entreprise à l'inscription (nom, boutique, secteur, adresse, téléphone, logo). Les données (produits, ventes, clients, fournisseurs...) sont strictement cloisonnées par entreprise (sécurité au niveau base de données).
- **4 rôles** :
  - **Admin plateforme** : voit toutes les entreprises, peut les suspendre/supprimer (page "Entreprises").
  - **Employeur** : accès complet à son entreprise (tableau de bord, stock, catégories, fournisseurs, clients, caisse, ventes, rapports, équipe, réglages entreprise).
  - **Gestionnaire de stock** : produits, catégories, fournisseurs uniquement.
  - **Caissier** : caisse + clients uniquement.
- **Comptes employés** :
  - Créés par l'employeur sans email de confirmation (via le Dashboard Supabase, voir plus bas), avec fiche complète (nom, prénom, téléphone, sexe, date/lieu de naissance, CNI, quartier, adresse, poste, salaire, photo).
  - Ou auto-inscription par l'employé avec un **code d'invitation à 6 caractères** donné par l'employeur (page "Mon entreprise") — reçoit un email de confirmation, apparaît "en attente" chez l'employeur qui peut Confirmer/Refuser.
- **Fiche employé détaillée** : infos personnelles + statistiques (ventes du jour / 7 jours / 30 jours) + historique complet de ses ventes.
- **Produits avancés** : code-barres (texte), photo, description, fournisseur, TVA, dates de fabrication/expiration, seuil d'alerte.
- **Catégories, fournisseurs, clients** : CRUD complet.
- **Caisse** : panier, remise, plusieurs moyens de paiement (Espèces, Wave, Orange Money, Free Money, Carte, Mixte), suivi ouverture/fermeture/dépôt/retrait de caisse.
- **Tickets PDF** téléchargeables, personnalisés avec le logo/nom de la boutique.
- **Rapports** : périodes journalier/hebdo/mensuel/annuel, export PDF et Excel, graphiques.
- **Notifications** (cloche) : comptes en attente + alertes de stock faible, pour l'employeur.
- **Journal d'activité** basique (ventes journalisées automatiquement).

## Pas encore implémenté (prochaines étapes)

- Intelligence artificielle (prévisions, détection de fraude, assistant conversationnel) — un chantier à part entière.
- Scan réel de code-barres/QR (caméra) — actuellement champ texte seulement.
- Notifications par email/SMS.
- Sauvegarde/restauration automatisée (Supabase gère déjà des backups infra selon ton plan).

## 1. Installer les dépendances

```bash
npm install
```

## 2. Configurer Supabase

1. Crée un projet sur [supabase.com](https://supabase.com) (si ce n'est pas déjà fait).
2. Va dans **SQL Editor** → **New query**, colle **tout** le contenu de `supabase/schema.sql`, puis **Run**.
   - Le script est écrit pour être rejoué sans danger même si tu avais déjà l'ancien schéma (il utilise `if not exists` partout).
3. Dans **Storage**, vérifie qu'un bucket **`photos`** existe (créé automatiquement par le script) — il sert aux photos de profils, produits et logos d'entreprise.
4. Dans **Project Settings > API Keys**, onglet **"Legacy anon, service_role API keys"**, récupère l'URL du projet et la clé **anon public**.
5. Copie `.env.example` vers un fichier **`.env`** (à la racine du projet, à côté de `package.json`) et renseigne :

```
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=ta-cle-anon-publique-complete
```

> **Authentication > Providers** : Email/Mot de passe est activé par défaut, rien à faire.

## 3. Lancer en développement

```bash
npm run dev
```

Ouvre l'URL affichée dans le terminal (ex: `http://localhost:5173`).

## 4. Créer ta première entreprise (employeur)

1. Sur la page de connexion, clique **"Créer mon entreprise (employeur)"**.
2. Remplis tes informations personnelles + celles de ton entreprise.
3. Ton compte employeur est **actif immédiatement**, pas besoin de confirmation email ni de manipulation SQL.
4. Une fois connecté, va dans **"Mon entreprise"** pour récupérer ton **code d'invitation** à donner à tes employés.

## 5. Ajouter des employés

**Option A — Sans email de confirmation (recommandé pour un premier employé rapide) :**
1. Dans ton projet Supabase → **Authentication > Users > Add user**.
2. Renseigne un email + mot de passe temporaire, et coche **"Auto Confirm User"**.
3. Le compte apparaît automatiquement dans l'app, page **"Équipe"**, section "En attente de validation".
4. Clique dessus → complète sa fiche (nom, prénom, poste, CNI, etc.), choisis son rôle (Caissier / Gestionnaire de stock), puis **Confirmer**.
5. Donne-lui son email + le mot de passe temporaire : il peut se connecter directement.

**Option B — L'employé s'inscrit lui-même :**
1. Il va sur la page de connexion → **"Rejoindre une entreprise (employé)"**.
2. Il entre le **code d'invitation** que tu lui as donné + ses informations + son email.
3. Il reçoit un email de confirmation Supabase.
4. Une fois son email confirmé, son compte apparaît "en attente" dans ta page **Équipe** → tu peux **Confirmer** ou **Refuser**.

## 6. Devenir administrateur de la plateforme (optionnel, une seule fois)

Réservé à toi si tu héberges plusieurs entreprises clientes sur la même instance. Dans le **SQL Editor** Supabase :

```sql
update profils set role = 'admin_plateforme', entreprise_id = null, statut = 'actif'
where id = (select id from auth.users where email = 'ton-email@exemple.com');
```

Reconnecte-toi : tu accèdes à la page **"Entreprises"** listant toutes les entreprises inscrites, avec suspension/suppression.

## 7. Déployer sur Vercel

```bash
npm install -g vercel   # si besoin
vercel
```

Ou depuis GitHub : pousse le repo, importe-le sur [vercel.com](https://vercel.com), ajoute les variables d'environnement `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` dans les réglages du projet, puis déploie (Vercel détecte Vite automatiquement).

## Structure du projet

```
src/
  components/Layout.jsx        # navigation selon le rôle
  components/RouteProtegee.jsx # contrôle d'accès (session, statut, rôle, entreprise suspendue)
  components/NotificationBell.jsx
  lib/supabase.js               # client Supabase
  lib/AuthContext.jsx           # session, profil, entreprise, connexion/inscription
  lib/format.js                 # FCFA, dates, numéro de ticket
  lib/storage.js                # upload de photos (bucket "photos")
  lib/pdf.js                    # tickets + rapports PDF (jsPDF)
  lib/excel.js                  # export Excel (SheetJS)
  hooks/useProduits.js, useCategories.js, useFournisseurs.js, useClients.js
  hooks/useVentes.js, useCaisse.js
  pages/Connexion.jsx
  pages/Dashboard.jsx           # employeur
  pages/Stock.jsx, Categories.jsx, Fournisseurs.jsx, Clients.jsx
  pages/Caisse.jsx, Ventes.jsx, Rapports.jsx
  pages/Equipe.jsx, DetailEmploye.jsx
  pages/Entreprise.jsx          # réglages de l'entreprise (employeur)
  pages/Entreprises.jsx         # admin plateforme
supabase/schema.sql             # schéma complet (tables, RLS, triggers, storage)
```
