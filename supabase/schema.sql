-- Kept. — Cloud sync schema for Supabase
-- Run this in your Supabase project's SQL Editor.

create table if not exists public.books (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  author text not null default '',
  cover text,
  pages integer,
  status text not null check (status in ('finished', 'reading', 'want')),
  rating integer check (rating is null or (rating >= 0 and rating <= 5)),
  finished_at text,
  started_at text,
  note text,
  added_at bigint not null,
  sample boolean default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.goals (
  user_id uuid not null references auth.users (id) on delete cascade,
  year text not null,
  target integer not null check (target >= 1 and target <= 999),
  updated_at timestamptz not null default now(),
  primary key (user_id, year)
);

-- Enable Row Level Security so users can only access their own data.
alter table public.books enable row level security;
alter table public.goals enable row level security;

create policy "Users can read their own books"
  on public.books for select
  using (auth.uid() = user_id);

create policy "Users can insert their own books"
  on public.books for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own books"
  on public.books for update
  using (auth.uid() = user_id);

create policy "Users can delete their own books"
  on public.books for delete
  using (auth.uid() = user_id);

create policy "Users can read their own goals"
  on public.goals for select
  using (auth.uid() = user_id);

create policy "Users can insert their own goals"
  on public.goals for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own goals"
  on public.goals for update
  using (auth.uid() = user_id);

create policy "Users can delete their own goals"
  on public.goals for delete
  using (auth.uid() = user_id);
