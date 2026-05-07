-- ============================================================
-- KopiKabin Schema — run this in Supabase SQL Editor
-- ============================================================

-- 1. PROFILES (linked to auth.users)
create table if not exists profiles (
  id         uuid primary key references auth.users on delete cascade,
  email      text not null,
  name       text not null,
  role       text not null default 'kurir' check (role in ('admin', 'kurir')),
  status     text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz default now()
);

alter table profiles enable row level security;

create policy "Authenticated users can read profiles"
  on profiles for select to authenticated using (true);

create policy "Users can insert own profile"
  on profiles for insert with check (auth.uid() = id);

create policy "Admins can update profiles"
  on profiles for update to authenticated
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));

create policy "Admins can delete profiles"
  on profiles for delete to authenticated
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));


-- 2. INVENTORY
create table if not exists inventory (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  price           integer not null default 0,
  cat             text not null default '',
  power           text not null default '',
  "desc"          text not null default '',
  image_url       text,
  stock_level     integer not null default 0,
  min_stock_level integer not null default 10,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

alter table inventory enable row level security;

create policy "Authenticated users can read inventory"
  on inventory for select to authenticated using (true);

create policy "Admins can insert inventory"
  on inventory for insert to authenticated
  with check (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));

create policy "Admins can update inventory"
  on inventory for update to authenticated
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));

create policy "Admins can delete inventory"
  on inventory for delete to authenticated
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));

-- Auto-update updated_at
create or replace function update_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

create trigger inventory_updated_at
  before update on inventory
  for each row execute function update_updated_at();


-- 3. REQUESTS
create table if not exists requests (
  id          uuid primary key default gen_random_uuid(),
  kurir_id    uuid not null references auth.users on delete cascade,
  kurir_name  text not null,
  items       jsonb not null default '[]',
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  note        text not null default '',
  created_at  timestamptz default now()
);

alter table requests enable row level security;

create policy "Kurirs can read own requests"
  on requests for select to authenticated
  using (
    kurir_id = auth.uid()
    or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

create policy "Kurirs can create requests"
  on requests for insert to authenticated
  with check (kurir_id = auth.uid());

create policy "Admins can update requests"
  on requests for update to authenticated
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));


-- 4. TRANSACTIONS
create table if not exists transactions (
  id           uuid primary key default gen_random_uuid(),
  kurir_id     uuid not null references auth.users on delete cascade,
  kurir_name   text not null,
  items        jsonb not null default '[]',
  total_amount integer not null default 0,
  type         text not null default 'sale' check (type in ('sale', 'restock', 'adjustment')),
  created_at   timestamptz default now()
);

alter table transactions enable row level security;

create policy "Kurirs can read own transactions"
  on transactions for select to authenticated
  using (
    kurir_id = auth.uid()
    or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

create policy "Kurirs can create transactions"
  on transactions for insert to authenticated
  with check (kurir_id = auth.uid());


-- 5. STOCK RPC FUNCTIONS (atomic — used by stockSync.ts)
create or replace function deduct_stock(p_inventory_id uuid, p_quantity int)
returns void language sql security definer as $$
  update inventory
  set stock_level = greatest(0, stock_level - p_quantity)
  where id = p_inventory_id;
$$;

create or replace function add_stock(p_inventory_id uuid, p_quantity int)
returns void language sql security definer as $$
  update inventory
  set stock_level = stock_level + p_quantity
  where id = p_inventory_id;
$$;


-- 6. ENABLE REALTIME
-- Run in Supabase Dashboard: Database > Replication > enable for these tables:
-- inventory, requests, transactions, profiles
-- Or via SQL:
alter publication supabase_realtime add table inventory;
alter publication supabase_realtime add table requests;
alter publication supabase_realtime add table transactions;
alter publication supabase_realtime add table profiles;
