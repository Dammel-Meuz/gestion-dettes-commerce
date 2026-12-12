-- À exécuter dans Supabase > SQL Editor.
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  phone text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  description text not null default 'Achat',
  amount numeric(12, 2) not null check (amount > 0),
  debt_date date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  debt_id uuid not null references public.debts(id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  payment_date date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.clients enable row level security;
alter table public.debts enable row level security;
alter table public.payments enable row level security;

-- RLS contrôle quelles lignes appartiennent à l'utilisateur ; GRANT autorise
-- le rôle connecté à appeler les opérations sur ces tables.
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.clients, public.debts, public.payments to authenticated;

create policy "Users manage their clients" on public.clients for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage their debts" on public.debts for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and exists (select 1 from public.clients where clients.id = client_id and clients.user_id = auth.uid()));
create policy "Users manage their payments" on public.payments for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and exists (select 1 from public.debts where debts.id = debt_id and debts.user_id = auth.uid()));
