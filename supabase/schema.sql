-- =====================================================================
-- Nebula CMS – Supabase schema (multi-tenant, RLS)
-- Jedna instance = mnoho webů. Každý řádek obsahu patří k jednomu site_id.
-- Spusť v SQL editoru Supabase (nebo jako migraci).
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------- Enumy ----------
create type member_role   as enum ('owner','admin','editor','viewer');
create type publish_state as enum ('draft','scheduled','published','archived');
create type lead_status   as enum ('new','in_progress','done','spam');
create type booking_state as enum ('pending','confirmed','cancelled','done');

-- ---------- Weby a členové ----------
create table sites (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  domain      text unique,
  locale      text not null default 'cs',
  locales     text[] not null default '{cs}',
  plan        text not null default 'start',          -- start | business | pro
  theme       jsonb not null default '{}'::jsonb,     -- design tokeny adminu
  settings    jsonb not null default '{}'::jsonb,     -- firma, IČO, kontakty, otevírací doba
  deploy_hook text,                                   -- URL pro rebuild po publikaci
  created_at  timestamptz not null default now()
);

create table site_members (
  site_id uuid not null references sites on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role    member_role not null default 'editor',
  primary key (site_id, user_id)
);

-- Katalog modulů a jejich zapnutí per web (feature flags)
create table modules (
  key         text primary key,                       -- 'services','blog','booking'...
  title       text not null,
  min_plan    text not null default 'start'
);

create table site_modules (
  site_id uuid not null references sites on delete cascade,
  module  text not null references modules,
  enabled boolean not null default true,
  config  jsonb not null default '{}'::jsonb,
  primary key (site_id, module)
);

-- ---------- Pomocné funkce pro RLS ----------
create or replace function is_member(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from site_members
                 where site_id = sid and user_id = auth.uid());
$$;

create or replace function has_role(sid uuid, roles member_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from site_members
                 where site_id = sid and user_id = auth.uid() and role = any(roles));
$$;

-- Společný trigger na updated_at
create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ---------- Média ----------
create table media (
  id         uuid primary key default gen_random_uuid(),
  site_id    uuid not null references sites on delete cascade,
  path       text not null,                           -- cesta ve Storage
  alt        text,
  mime       text,
  width      int, height int, size_bytes int,
  folder     text default '/',
  created_at timestamptz not null default now()
);

-- ---------- Stránky a sekce (page builder) ----------
create table pages (
  id           uuid primary key default gen_random_uuid(),
  site_id      uuid not null references sites on delete cascade,
  slug         text not null,
  title        text not null,
  seo          jsonb not null default '{}'::jsonb,    -- title, description, og_image, noindex
  state        publish_state not null default 'draft',
  publish_at   timestamptz,
  updated_at   timestamptz not null default now(),
  unique (site_id, slug)
);

create table sections (
  id       uuid primary key default gen_random_uuid(),
  site_id  uuid not null references sites on delete cascade,
  page_id  uuid not null references pages on delete cascade,
  type     text not null,                             -- hero | services | cta | faq | gallery...
  position int  not null default 0,
  visible  boolean not null default true,
  data     jsonb not null default '{}'::jsonb         -- obsah dle JSON schématu typu
);

create table page_versions (                           -- historie a vrácení změn
  id         uuid primary key default gen_random_uuid(),
  site_id    uuid not null references sites on delete cascade,
  page_id    uuid not null references pages on delete cascade,
  snapshot   jsonb not null,
  author     uuid references auth.users,
  created_at timestamptz not null default now()
);

-- ---------- Obsahové moduly ----------
create table services (
  id        uuid primary key default gen_random_uuid(),
  site_id   uuid not null references sites on delete cascade,
  title     text not null,
  subtitle  text,
  body      text,
  image_id  uuid references media on delete set null,
  price     text,                                     -- text: "od 790 Kč"
  category  text,
  position  int not null default 0,
  state     publish_state not null default 'published'
);

create table posts (
  id         uuid primary key default gen_random_uuid(),
  site_id    uuid not null references sites on delete cascade,
  slug       text not null,
  title      text not null,
  excerpt    text,
  body       text,
  cover_id   uuid references media on delete set null,
  tags       text[] default '{}',
  seo        jsonb not null default '{}'::jsonb,
  state      publish_state not null default 'draft',
  publish_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (site_id, slug)
);

create table gallery_items (
  id       uuid primary key default gen_random_uuid(),
  site_id  uuid not null references sites on delete cascade,
  album    text not null default 'default',
  media_id uuid not null references media on delete cascade,
  media_after_id uuid references media on delete set null,  -- před/po
  caption  text,
  position int not null default 0
);

create table faqs (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references sites on delete cascade,
  question text not null, answer text not null, position int not null default 0
);

create table reviews (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references sites on delete cascade,
  author text not null, rating int check (rating between 1 and 5),
  body text, source text default 'manual', visible boolean not null default true
);

create table menu_items (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references sites on delete cascade,
  area text not null default 'header',                -- header | footer
  label text not null, href text not null,
  parent_id uuid references menu_items on delete cascade,
  position int not null default 0
);

-- ---------- Byznys ----------
create table leads (
  id         uuid primary key default gen_random_uuid(),
  site_id    uuid not null references sites on delete cascade,
  name       text not null,
  email      text, phone text,
  message    text,
  source     text,                                    -- formulář, kalkulačka, rezervace
  payload    jsonb not null default '{}'::jsonb,      -- např. vybrané služby a cena z kalkulačky
  status     lead_status not null default 'new',
  note       text,
  created_at timestamptz not null default now()
);

create table booking_slots (                           -- pravidelná dostupnost
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references sites on delete cascade,
  weekday int not null check (weekday between 1 and 7),
  start_time time not null, end_time time not null,
  slot_minutes int not null default 30, capacity int not null default 1
);

create table bookings (
  id         uuid primary key default gen_random_uuid(),
  site_id    uuid not null references sites on delete cascade,
  service_id uuid references services on delete set null,
  starts_at  timestamptz not null,
  duration_min int not null default 30,
  customer   jsonb not null,                          -- name, email, phone, vozidlo...
  state      booking_state not null default 'pending',
  created_at timestamptz not null default now()
);

create table price_calculators (                       -- konfigurátor ceny (např. přezouvání)
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references sites on delete cascade,
  name text not null,
  definition jsonb not null                           -- kroky, volby, ceny, vzorce
);

create table products (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references sites on delete cascade,
  name text not null, description text, price_cents int not null,
  currency text not null default 'CZK', stock int, image_id uuid references media,
  state publish_state not null default 'draft'
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references sites on delete cascade,
  items jsonb not null, total_cents int not null,
  customer jsonb not null, status text not null default 'new',
  created_at timestamptz not null default now()
);

-- ---------- Marketing a systém ----------
create table redirects (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references sites on delete cascade,
  from_path text not null, to_path text not null, code int not null default 301,
  unique (site_id, from_path)
);

create table subscribers (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references sites on delete cascade,
  email text not null, consent_at timestamptz not null default now(),
  unique (site_id, email)
);

create table audit_log (
  id bigint generated always as identity primary key,
  site_id uuid not null references sites on delete cascade,
  user_id uuid references auth.users,
  action text not null, entity text, entity_id uuid,
  diff jsonb, created_at timestamptz not null default now()
);

-- Hooky pro integrace (Edith AI, Taxee, deploy)
create table integrations (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references sites on delete cascade,
  kind text not null,                                  -- 'edith' | 'taxee' | 'webhook'
  config jsonb not null default '{}'::jsonb,           -- tajemství ukládej do Vault, ne sem
  enabled boolean not null default false,
  unique (site_id, kind)
);

-- ---------- Indexy ----------
create index on sections (page_id, position);
create index on services (site_id, position);
create index on posts (site_id, state, publish_at desc);
create index on leads (site_id, status, created_at desc);
create index on bookings (site_id, starts_at);
create index on audit_log (site_id, created_at desc);

-- ---------- Triggery ----------
create trigger t_pages_upd before update on pages for each row execute function touch_updated_at();
create trigger t_posts_upd before update on posts for each row execute function touch_updated_at();

-- =====================================================================
-- RLS
-- Vzor: veřejnost čte jen publikovaný obsah, členové webu spravují svůj web.
-- =====================================================================

-- Tabulky s plnou správou členy (editor+) a veřejným čtením publikovaného obsahu
do $$
declare t text;
begin
  foreach t in array array['pages','sections','services','posts','gallery_items',
                           'faqs','reviews','menu_items','media','price_calculators',
                           'products','booking_slots','redirects']
  loop
    execute format('alter table %I enable row level security', t);
    execute format($p$create policy "%1$s_manage" on %1$I for all to authenticated
      using (has_role(site_id, '{owner,admin,editor}'))
      with check (has_role(site_id, '{owner,admin,editor}'))$p$, t);
    execute format($p$create policy "%1$s_view" on %1$I for select to authenticated
      using (is_member(site_id))$p$, t);
  end loop;
end $$;

-- Veřejné čtení (anon) – jen to, co je publikované / viditelné
create policy pages_public    on pages    for select to anon using (state = 'published');
create policy posts_public    on posts    for select to anon using (state = 'published');
create policy services_public on services for select to anon using (state = 'published');
create policy sections_public on sections for select to anon using (
  visible and exists (select 1 from pages p where p.id = page_id and p.state = 'published'));
create policy gallery_public  on gallery_items for select to anon using (true);
create policy faqs_public     on faqs     for select to anon using (true);
create policy reviews_public  on reviews  for select to anon using (visible);
create policy menu_public     on menu_items for select to anon using (true);
create policy media_public    on media    for select to anon using (true);
create policy slots_public    on booking_slots for select to anon using (true);
create policy calc_public     on price_calculators for select to anon using (true);
create policy products_public on products for select to anon using (state = 'published');
create policy redirects_public on redirects for select to anon using (true);

-- Poptávky, rezervace, objednávky, odběratelé: anon smí jen vkládat, číst smí členové
alter table leads enable row level security;
create policy leads_insert on leads for insert to anon, authenticated with check (true);
create policy leads_manage on leads for all to authenticated
  using (is_member(site_id)) with check (is_member(site_id));

alter table bookings enable row level security;
create policy bookings_insert on bookings for insert to anon, authenticated with check (true);
create policy bookings_manage on bookings for all to authenticated
  using (is_member(site_id)) with check (is_member(site_id));

alter table orders enable row level security;
create policy orders_insert on orders for insert to anon, authenticated with check (true);
create policy orders_manage on orders for all to authenticated
  using (is_member(site_id)) with check (is_member(site_id));

alter table subscribers enable row level security;
create policy subs_insert on subscribers for insert to anon, authenticated with check (true);
create policy subs_manage on subscribers for all to authenticated
  using (has_role(site_id, '{owner,admin,editor}'));

-- Weby, členové, moduly, integrace, historie
alter table sites enable row level security;
create policy sites_view   on sites for select to authenticated using (is_member(id));
create policy sites_update on sites for update to authenticated using (has_role(id, '{owner,admin}'));

alter table site_members enable row level security;
create policy members_view   on site_members for select to authenticated using (is_member(site_id));
create policy members_manage on site_members for all to authenticated
  using (has_role(site_id, '{owner,admin}')) with check (has_role(site_id, '{owner,admin}'));

alter table site_modules enable row level security;
create policy sm_view   on site_modules for select to authenticated using (is_member(site_id));
create policy sm_manage on site_modules for all to authenticated
  using (has_role(site_id, '{owner,admin}')) with check (has_role(site_id, '{owner,admin}'));

alter table modules enable row level security;
create policy modules_read on modules for select to authenticated, anon using (true);

alter table integrations enable row level security;
create policy int_manage on integrations for all to authenticated
  using (has_role(site_id, '{owner,admin}')) with check (has_role(site_id, '{owner,admin}'));

alter table page_versions enable row level security;
create policy pv_view on page_versions for select to authenticated using (is_member(site_id));
create policy pv_ins  on page_versions for insert to authenticated
  with check (has_role(site_id, '{owner,admin,editor}'));

alter table audit_log enable row level security;
create policy audit_view on audit_log for select to authenticated using (has_role(site_id, '{owner,admin}'));

-- ---------- Výchozí katalog modulů ----------
insert into modules (key, title, min_plan) values
 ('pages','Stránky a sekce','start'), ('services','Služby a ceník','start'),
 ('media','Média','start'), ('seo','SEO a přesměrování','start'),
 ('blog','Blog a aktuality','business'), ('gallery','Galerie a reference','business'),
 ('faq','FAQ','business'), ('leads','Poptávky','business'), ('reviews','Recenze','business'),
 ('booking','Rezervace','pro'), ('calc','Kalkulačky','pro'), ('shop','E-shop','pro'),
 ('newsletter','Newsletter','pro'), ('invoice','Fakturace (Taxee)','pro'), ('ai','AI asistent (Edith)','pro');

-- ---------- Založení nového webu jedním voláním ----------
create or replace function create_site(p_name text, p_slug text, p_plan text default 'start')
returns uuid language plpgsql security definer set search_path = public as $$
declare sid uuid;
begin
  insert into sites (name, slug, plan) values (p_name, p_slug, p_plan) returning id into sid;
  insert into site_members (site_id, user_id, role) values (sid, auth.uid(), 'owner');
  insert into site_modules (site_id, module)
    select sid, key from modules
    where min_plan = 'start'
       or (p_plan in ('business','pro') and min_plan = 'business')
       or (p_plan = 'pro' and min_plan = 'pro');
  return sid;
end $$;
