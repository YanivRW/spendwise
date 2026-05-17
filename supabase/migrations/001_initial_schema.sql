-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Categories table
create table if not exists public.categories (
  id           uuid primary key default uuid_generate_v4(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  name         text not null,
  color        text not null default '#6B7280',
  icon         text not null default '📦',
  monthly_budget numeric(10,2),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Expenses table
create table if not exists public.expenses (
  id               uuid primary key default uuid_generate_v4(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  category_id      uuid references public.categories(id) on delete set null,
  name             text not null,
  business         text not null,
  price            numeric(10,2) not null check (price > 0),
  date_time        timestamptz not null,
  description      text,
  source           text not null default 'manual' check (source in ('auto','manual')),
  raw_notification text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Indexes
create index if not exists categories_user_id_idx on public.categories(user_id);
create index if not exists expenses_user_id_idx on public.expenses(user_id);
create index if not exists expenses_date_time_idx on public.expenses(user_id, date_time desc);
create index if not exists expenses_updated_at_idx on public.expenses(user_id, updated_at desc);
create index if not exists categories_updated_at_idx on public.categories(user_id, updated_at desc);

-- Row Level Security
alter table public.categories enable row level security;
alter table public.expenses enable row level security;

create policy "Users can manage their own categories"
  on public.categories for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can manage their own expenses"
  on public.expenses for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Auto-update updated_at
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger categories_updated_at before update on public.categories
  for each row execute function public.touch_updated_at();

create trigger expenses_updated_at before update on public.expenses
  for each row execute function public.touch_updated_at();
