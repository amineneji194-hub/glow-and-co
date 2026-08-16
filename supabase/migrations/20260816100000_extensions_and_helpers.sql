-- Extensions requises (SCHEMA.md §Conventions)
create extension if not exists "pgcrypto"; -- gen_random_uuid, gen_random_bytes
create extension if not exists "btree_gist"; -- indispensable aux contraintes d'exclusion
create extension if not exists "pg_trgm"; -- recherche floue sur les noms de clientes

-- Fonction générique de maintenance de `updated_at`, branchée par trigger sur
-- chaque table qui porte cette colonne.
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
