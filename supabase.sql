-- Run once in Supabase → SQL Editor. Stores every edit made in the Growth Center.
create table if not exists public.gc_changes (
  id bigserial primary key,
  table_name text not null,
  record_id text not null,
  op text not null default 'upsert' check (op in ('upsert','delete')),
  data jsonb,
  actor text default 'user',
  note text,
  created_at timestamptz not null default now()
);
create index if not exists gc_changes_table_record on public.gc_changes (table_name, record_id);
-- Only the server (service-role key) reads and writes; no public access.
alter table public.gc_changes enable row level security;
