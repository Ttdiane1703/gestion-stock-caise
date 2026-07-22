-- ============================================================
-- Schéma complet : Gestion de Stock & Caisse — Multi-entreprises
-- À exécuter dans Supabase > SQL Editor (remplace tout l'ancien schéma)
-- ⚠️ Si tu avais déjà l'ancien schéma, ce script le fait évoluer
--    sans perdre tes données grâce aux "if not exists".
-- ============================================================

create extension if not exists "uuid-ossp";

-- ============================================================
-- ENTREPRISES
-- ============================================================
create table if not exists entreprises (
  id uuid primary key default uuid_generate_v4(),
  nom text not null,
  nom_boutique text,
  secteur text,
  adresse text,
  telephone text,
  email text,
  logo_url text,
  code_invitation text unique not null,
  abonnement text not null default 'gratuit',
  statut text not null default 'actif' check (statut in ('actif', 'suspendu')),
  created_at timestamptz not null default now()
);

-- ============================================================
-- PROFILS (comptes utilisateurs, liés à auth.users)
-- ============================================================
create table if not exists profils (
  id uuid primary key references auth.users(id) on delete cascade,
  entreprise_id uuid references entreprises(id) on delete cascade,
  nom text not null,
  prenom text,
  telephone text,
  email text,
  sexe text check (sexe in ('homme', 'femme')),
  date_naissance date,
  lieu_naissance text,
  numero_cni text,
  quartier text,
  adresse text,
  poste text,
  salaire numeric(12,2),
  photo_url text,
  role text not null default 'caissier' check (role in ('admin_plateforme', 'employeur', 'caissier', 'gestionnaire_stock')),
  statut text not null default 'en_attente' check (statut in ('en_attente', 'actif', 'refuse', 'desactive')),
  created_at timestamptz not null default now()
);

alter table profils add column if not exists entreprise_id uuid references entreprises(id) on delete cascade;
alter table profils add column if not exists prenom text;
alter table profils add column if not exists telephone text;
alter table profils add column if not exists email text;
alter table profils add column if not exists sexe text;
alter table profils add column if not exists date_naissance date;
alter table profils add column if not exists lieu_naissance text;
alter table profils add column if not exists numero_cni text;
alter table profils add column if not exists quartier text;
alter table profils add column if not exists adresse text;
alter table profils add column if not exists poste text;
alter table profils add column if not exists salaire numeric(12,2);
alter table profils add column if not exists photo_url text;
alter table profils add column if not exists statut text not null default 'en_attente';

create index if not exists idx_profils_entreprise on profils(entreprise_id);

-- ============================================================
-- Fonctions utilitaires (security definer, pas de récursion RLS)
-- ============================================================
create or replace function current_user_role()
returns text as $$
  select role from public.profils where id = auth.uid();
$$ language sql stable security definer;

create or replace function current_user_statut()
returns text as $$
  select statut from public.profils where id = auth.uid();
$$ language sql stable security definer;

create or replace function current_user_actif()
returns boolean as $$
  select coalesce(statut = 'actif', false) from public.profils where id = auth.uid();
$$ language sql stable security definer;

create or replace function current_user_entreprise()
returns uuid as $$
  select entreprise_id from public.profils where id = auth.uid();
$$ language sql stable security definer;

create or replace function generer_code_invitation()
returns text as $$
  select upper(substr(md5(random()::text), 1, 6));
$$ language sql volatile;

-- ============================================================
-- Trigger : création automatique de l'entreprise + profil à l'inscription
-- Lit les métadonnées passées par supabase.auth.signUp({ options: { data } })
-- ============================================================
create or replace function handle_new_user()
returns trigger as $$
declare
  meta jsonb := new.raw_user_meta_data;
  type_inscription text := meta->>'type_inscription';
  nouvelle_entreprise_id uuid;
  code text;
  entreprise_existante_id uuid;
begin
  if type_inscription = 'employeur' then
    -- Génère un code d'invitation unique
    loop
      code := generer_code_invitation();
      exit when not exists (select 1 from entreprises where code_invitation = code);
    end loop;

    insert into entreprises (nom, nom_boutique, secteur, adresse, telephone, email, code_invitation)
    values (
      coalesce(meta->>'nom_entreprise', 'Mon entreprise'),
      meta->>'nom_boutique',
      meta->>'secteur',
      meta->>'adresse_entreprise',
      meta->>'telephone_entreprise',
      new.email,
      code
    )
    returning id into nouvelle_entreprise_id;

    insert into profils (id, entreprise_id, nom, prenom, telephone, email, role, statut)
    values (
      new.id,
      nouvelle_entreprise_id,
      coalesce(meta->>'nom', split_part(new.email, '@', 1)),
      meta->>'prenom',
      meta->>'telephone',
      new.email,
      'employeur',
      'actif'
    );

  elsif type_inscription = 'employe' then
    select id into entreprise_existante_id
    from entreprises
    where code_invitation = upper(meta->>'code_invitation');

    if entreprise_existante_id is null then
      raise exception 'Code entreprise invalide.';
    end if;

    insert into profils (id, entreprise_id, nom, prenom, telephone, email, role, statut)
    values (
      new.id,
      entreprise_existante_id,
      coalesce(meta->>'nom', split_part(new.email, '@', 1)),
      meta->>'prenom',
      meta->>'telephone',
      new.email,
      'caissier',
      'en_attente'
    );

  else
    -- Compte créé directement par un employeur via le Dashboard Supabase
    -- (Auto Confirm activé) : profil en attente à compléter dans l'app.
    insert into profils (id, nom, email, role, statut)
    values (new.id, split_part(new.email, '@', 1), new.email, 'caissier', 'en_attente');
  end if;

  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists trg_handle_new_user on auth.users;
create trigger trg_handle_new_user
  after insert on auth.users
  for each row execute function handle_new_user();

-- ============================================================
-- CATÉGORIES
-- ============================================================
create table if not exists categories (
  id uuid primary key default uuid_generate_v4(),
  entreprise_id uuid not null references entreprises(id) on delete cascade,
  nom text not null,
  description text,
  created_at timestamptz not null default now(),
  unique (entreprise_id, nom)
);

-- ============================================================
-- FOURNISSEURS
-- ============================================================
create table if not exists fournisseurs (
  id uuid primary key default uuid_generate_v4(),
  entreprise_id uuid not null references entreprises(id) on delete cascade,
  nom text not null,
  telephone text,
  email text,
  adresse text,
  ville text,
  pays text,
  created_at timestamptz not null default now()
);

-- ============================================================
-- CLIENTS
-- ============================================================
create table if not exists clients (
  id uuid primary key default uuid_generate_v4(),
  entreprise_id uuid not null references entreprises(id) on delete cascade,
  nom text not null,
  telephone text,
  email text,
  adresse text,
  points_fidelite integer not null default 0,
  created_at timestamptz not null default now()
);

-- ============================================================
-- PRODUITS
-- ============================================================
create table if not exists produits (
  id uuid primary key default uuid_generate_v4(),
  entreprise_id uuid not null references entreprises(id) on delete cascade,
  nom text not null,
  description text,
  code_barres text,
  photo_url text,
  categorie_id uuid references categories(id) on delete set null,
  fournisseur_id uuid references fournisseurs(id) on delete set null,
  prix_achat numeric(12,2) not null default 0,
  prix_vente numeric(12,2) not null default 0,
  tva numeric(5,2) not null default 0,
  quantite integer not null default 0,
  seuil_alerte integer not null default 5,
  unite text not null default 'unité',
  date_fabrication date,
  date_expiration date,
  actif boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table produits add column if not exists entreprise_id uuid references entreprises(id) on delete cascade;
alter table produits add column if not exists description text;
alter table produits add column if not exists code_barres text;
alter table produits add column if not exists photo_url text;
alter table produits add column if not exists fournisseur_id uuid references fournisseurs(id) on delete set null;
alter table produits add column if not exists tva numeric(5,2) not null default 0;
alter table produits add column if not exists date_fabrication date;
alter table produits add column if not exists date_expiration date;

create index if not exists idx_produits_entreprise on produits(entreprise_id);
create index if not exists idx_produits_categorie on produits(categorie_id);

-- ============================================================
-- MOUVEMENTS DE STOCK
-- ============================================================
create table if not exists mouvements_stock (
  id uuid primary key default uuid_generate_v4(),
  entreprise_id uuid not null references entreprises(id) on delete cascade,
  produit_id uuid not null references produits(id) on delete cascade,
  type text not null check (type in ('entree', 'sortie', 'ajustement', 'vente')),
  quantite integer not null,
  motif text,
  created_at timestamptz not null default now()
);

alter table mouvements_stock add column if not exists entreprise_id uuid references entreprises(id) on delete cascade;
create index if not exists idx_mouvements_produit on mouvements_stock(produit_id);

-- ============================================================
-- CAISSE (ouverture / fermeture / dépôt / retrait)
-- ============================================================
create table if not exists caisse_mouvements (
  id uuid primary key default uuid_generate_v4(),
  entreprise_id uuid not null references entreprises(id) on delete cascade,
  type text not null check (type in ('ouverture', 'fermeture', 'depot', 'retrait')),
  montant numeric(12,2) not null default 0,
  notes text,
  cree_par uuid references profils(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ============================================================
-- VENTES
-- ============================================================
create table if not exists ventes (
  id uuid primary key default uuid_generate_v4(),
  entreprise_id uuid not null references entreprises(id) on delete cascade,
  numero_ticket text not null unique,
  vendeur_id uuid references profils(id) on delete set null,
  client_id uuid references clients(id) on delete set null,
  total numeric(12,2) not null default 0,
  remise numeric(12,2) not null default 0,
  tva_totale numeric(12,2) not null default 0,
  mode_paiement text not null default 'especes' check (mode_paiement in ('especes', 'wave', 'orange_money', 'free_money', 'carte', 'mixte')),
  montant_recu numeric(12,2),
  monnaie_rendue numeric(12,2),
  created_at timestamptz not null default now()
);

alter table ventes add column if not exists entreprise_id uuid references entreprises(id) on delete cascade;
alter table ventes add column if not exists client_id uuid references clients(id) on delete set null;
alter table ventes add column if not exists remise numeric(12,2) not null default 0;
alter table ventes add column if not exists tva_totale numeric(12,2) not null default 0;

-- ============================================================
-- LIGNES DE VENTE
-- ============================================================
create table if not exists ventes_lignes (
  id uuid primary key default uuid_generate_v4(),
  vente_id uuid not null references ventes(id) on delete cascade,
  produit_id uuid references produits(id) on delete set null,
  nom_produit text not null,
  prix_unitaire numeric(12,2) not null,
  quantite integer not null,
  sous_total numeric(12,2) not null
);

create index if not exists idx_lignes_vente on ventes_lignes(vente_id);

-- ============================================================
-- JOURNAL D'ACTIVITÉ
-- ============================================================
create table if not exists journal_activite (
  id uuid primary key default uuid_generate_v4(),
  entreprise_id uuid references entreprises(id) on delete cascade,
  profil_id uuid references profils(id) on delete set null,
  action text not null,
  details text,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Trigger : décrémente le stock + journalise après une vente
-- ============================================================
create or replace function decrementer_stock()
returns trigger as $$
declare
  v_entreprise_id uuid;
begin
  select entreprise_id into v_entreprise_id from produits where id = new.produit_id;

  update produits
  set quantite = quantite - new.quantite,
      updated_at = now()
  where id = new.produit_id;

  insert into mouvements_stock (entreprise_id, produit_id, type, quantite, motif)
  values (v_entreprise_id, new.produit_id, 'vente', -new.quantite, 'Vente ticket');

  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists trg_decrementer_stock on ventes_lignes;
create trigger trg_decrementer_stock
  after insert on ventes_lignes
  for each row
  when (new.produit_id is not null)
  execute function decrementer_stock();

create or replace function journaliser_vente()
returns trigger as $$
begin
  insert into journal_activite (entreprise_id, profil_id, action, details)
  values (new.entreprise_id, new.vendeur_id, 'vente', 'Ticket ' || new.numero_ticket || ' — ' || new.total || ' FCFA');
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists trg_journaliser_vente on ventes;
create trigger trg_journaliser_vente
  after insert on ventes
  for each row execute function journaliser_vente();

-- ============================================================
-- STORAGE : bucket public pour les photos (produits, profils, logos)
-- ============================================================
insert into storage.buckets (id, name, public)
values ('photos', 'photos', true)
on conflict (id) do nothing;

drop policy if exists "lecture_publique_photos" on storage.objects;
create policy "lecture_publique_photos" on storage.objects
  for select using (bucket_id = 'photos');

drop policy if exists "upload_photos_authentifie" on storage.objects;
create policy "upload_photos_authentifie" on storage.objects
  for insert with check (bucket_id = 'photos' and auth.role() = 'authenticated');

drop policy if exists "modifier_photos_authentifie" on storage.objects;
create policy "modifier_photos_authentifie" on storage.objects
  for update using (bucket_id = 'photos' and auth.role() = 'authenticated');

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table entreprises enable row level security;
alter table profils enable row level security;
alter table categories enable row level security;
alter table fournisseurs enable row level security;
alter table clients enable row level security;
alter table produits enable row level security;
alter table mouvements_stock enable row level security;
alter table caisse_mouvements enable row level security;
alter table ventes enable row level security;
alter table ventes_lignes enable row level security;
alter table journal_activite enable row level security;

-- ENTREPRISES
drop policy if exists "voir_son_entreprise" on entreprises;
create policy "voir_son_entreprise" on entreprises
  for select using (id = current_user_entreprise() or current_user_role() = 'admin_plateforme');
drop policy if exists "employeur_modifie_entreprise" on entreprises;
create policy "employeur_modifie_entreprise" on entreprises
  for update using (id = current_user_entreprise() and current_user_role() = 'employeur');
drop policy if exists "admin_suspend_entreprise" on entreprises;
create policy "admin_suspend_entreprise" on entreprises
  for update using (current_user_role() = 'admin_plateforme');
drop policy if exists "admin_supprime_entreprise" on entreprises;
create policy "admin_supprime_entreprise" on entreprises
  for delete using (current_user_role() = 'admin_plateforme');

-- PROFILS
drop policy if exists "voir_profils_entreprise" on profils;
create policy "voir_profils_entreprise" on profils
  for select using (
    id = auth.uid()
    or entreprise_id = current_user_entreprise()
    or (entreprise_id is null and current_user_role() = 'employeur')
    or current_user_role() = 'admin_plateforme'
  );
drop policy if exists "employeur_gere_profils" on profils;
create policy "employeur_gere_profils" on profils
  for update using (
    (
      (entreprise_id = current_user_entreprise() or entreprise_id is null)
      and current_user_role() = 'employeur'
    )
    or id = auth.uid()
  );
drop policy if exists "employeur_refuse_profils" on profils;
create policy "employeur_refuse_profils" on profils
  for delete using (
    entreprise_id = current_user_entreprise()
    and current_user_role() = 'employeur'
    and id <> auth.uid()
  );

-- CATEGORIES
drop policy if exists "lecture_categories" on categories;
create policy "lecture_categories" on categories
  for select using (entreprise_id = current_user_entreprise() and current_user_actif());
drop policy if exists "gestion_categories" on categories;
create policy "gestion_categories" on categories
  for all using (
    entreprise_id = current_user_entreprise()
    and current_user_role() in ('employeur', 'gestionnaire_stock')
  ) with check (
    entreprise_id = current_user_entreprise()
    and current_user_role() in ('employeur', 'gestionnaire_stock')
  );

-- FOURNISSEURS
drop policy if exists "lecture_fournisseurs" on fournisseurs;
create policy "lecture_fournisseurs" on fournisseurs
  for select using (entreprise_id = current_user_entreprise() and current_user_actif());
drop policy if exists "gestion_fournisseurs" on fournisseurs;
create policy "gestion_fournisseurs" on fournisseurs
  for all using (
    entreprise_id = current_user_entreprise()
    and current_user_role() in ('employeur', 'gestionnaire_stock')
  ) with check (
    entreprise_id = current_user_entreprise()
    and current_user_role() in ('employeur', 'gestionnaire_stock')
  );

-- CLIENTS
drop policy if exists "lecture_clients" on clients;
create policy "lecture_clients" on clients
  for select using (entreprise_id = current_user_entreprise() and current_user_actif());
drop policy if exists "gestion_clients" on clients;
create policy "gestion_clients" on clients
  for all using (
    entreprise_id = current_user_entreprise()
    and current_user_role() in ('employeur', 'caissier')
  ) with check (
    entreprise_id = current_user_entreprise()
    and current_user_role() in ('employeur', 'caissier')
  );

-- PRODUITS
drop policy if exists "lecture_produits" on produits;
create policy "lecture_produits" on produits
  for select using (entreprise_id = current_user_entreprise() and current_user_actif());
drop policy if exists "gestion_produits" on produits;
create policy "gestion_produits" on produits
  for all using (
    entreprise_id = current_user_entreprise()
    and current_user_role() in ('employeur', 'gestionnaire_stock')
  ) with check (
    entreprise_id = current_user_entreprise()
    and current_user_role() in ('employeur', 'gestionnaire_stock')
  );

-- MOUVEMENTS DE STOCK
drop policy if exists "lecture_mouvements" on mouvements_stock;
create policy "lecture_mouvements" on mouvements_stock
  for select using (entreprise_id = current_user_entreprise() and current_user_actif());
drop policy if exists "ecrit_mouvements" on mouvements_stock;
create policy "ecrit_mouvements" on mouvements_stock
  for insert with check (
    entreprise_id = current_user_entreprise()
    and current_user_role() in ('employeur', 'gestionnaire_stock')
  );

-- CAISSE
drop policy if exists "lecture_caisse" on caisse_mouvements;
create policy "lecture_caisse" on caisse_mouvements
  for select using (entreprise_id = current_user_entreprise() and current_user_actif());
drop policy if exists "ecrit_caisse" on caisse_mouvements;
create policy "ecrit_caisse" on caisse_mouvements
  for insert with check (
    entreprise_id = current_user_entreprise()
    and current_user_role() in ('employeur', 'caissier')
  );

-- VENTES
drop policy if exists "lecture_ventes" on ventes;
create policy "lecture_ventes" on ventes
  for select using (entreprise_id = current_user_entreprise() and current_user_actif());
drop policy if exists "creation_ventes" on ventes;
create policy "creation_ventes" on ventes
  for insert with check (
    entreprise_id = current_user_entreprise()
    and current_user_role() in ('employeur', 'caissier')
  );

-- VENTES_LIGNES (scope via la vente parente)
drop policy if exists "lecture_lignes" on ventes_lignes;
create policy "lecture_lignes" on ventes_lignes
  for select using (
    exists (select 1 from ventes v where v.id = vente_id and v.entreprise_id = current_user_entreprise())
  );
drop policy if exists "creation_lignes" on ventes_lignes;
create policy "creation_lignes" on ventes_lignes
  for insert with check (
    exists (select 1 from ventes v where v.id = vente_id and v.entreprise_id = current_user_entreprise())
    and current_user_role() in ('employeur', 'caissier')
  );

-- JOURNAL D'ACTIVITÉ
drop policy if exists "lecture_journal" on journal_activite;
create policy "lecture_journal" on journal_activite
  for select using (entreprise_id = current_user_entreprise() and current_user_role() = 'employeur');

-- ============================================================
-- ⚠️ ÉTAPE MANUELLE — Créer un administrateur de la plateforme (optionnel)
-- Un admin_plateforme voit toutes les entreprises. Il n'y a pas d'auto-inscription
-- pour ce rôle (sécurité). Après avoir créé un compte normal (employeur ou employé),
-- promeus-le manuellement :
--
-- update profils set role = 'admin_plateforme', entreprise_id = null, statut = 'actif'
-- where id = (select id from auth.users where email = 'admin@exemple.com');
-- ============================================================
