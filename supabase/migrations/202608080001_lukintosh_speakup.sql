create extension if not exists pgcrypto;

do $$ begin
  create type report_status as enum ('NEW','RISK_ASSESSMENT','UNDER_REVIEW','INVESTIGATING','AWAITING_REPORTER','ESCALATED','RESOLVED','CLOSED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type report_priority as enum ('LOW','NORMAL','HIGH','CRITICAL');
exception when duplicate_object then null; end $$;

do $$ begin
  create type admin_role as enum ('Investigator','Safeguarding Officer','Compliance Officer','Administrator');
exception when duplicate_object then null; end $$;

do $$ begin
  create type message_sender_type as enum ('reporter','staff');
exception when duplicate_object then null; end $$;

create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  case_id text not null unique check (case_id ~ '^LKNT-[0-9]{4}-[A-Z0-9]{6,10}$'),
  access_key_hash text not null,
  access_key_salt text not null,
  categories text[] not null check (array_length(categories, 1) >= 1),
  is_anonymous boolean not null default true,
  reporter_name text,
  reporter_email text,
  reporter_phone text,
  what_happened text not null check (char_length(what_happened) between 20 and 12000),
  happened_at text,
  location text,
  involved_people text,
  witnesses text,
  ongoing text not null check (ongoing in ('Yes','No','I''m not sure')),
  current_risk text not null check (current_risk in ('Yes','No','I''m not sure')),
  immediate_danger text not null check (immediate_danger in ('Yes','No','I''m not sure')),
  status report_status not null default 'NEW',
  priority report_priority not null default 'NORMAL',
  safeguarding_required boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists report_people (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references reports(id) on delete cascade,
  display_name text not null,
  relationship text,
  created_at timestamptz not null default now()
);

create table if not exists report_attachments (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references reports(id) on delete cascade,
  storage_path text not null unique,
  file_name text not null,
  content_type text not null,
  byte_size bigint not null check (byte_size > 0 and byte_size <= 26214400),
  created_at timestamptz not null default now()
);

create table if not exists report_messages (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references reports(id) on delete cascade,
  sender_type message_sender_type not null,
  author_user_id uuid references auth.users(id),
  body text not null check (char_length(body) between 2 and 5000),
  created_at timestamptz not null default now()
);

create table if not exists report_status_history (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references reports(id) on delete cascade,
  status report_status not null,
  actor_type text not null default 'system' check (actor_type in ('system','admin')),
  actor_user_id uuid references auth.users(id),
  reason text,
  created_at timestamptz not null default now()
);

create table if not exists internal_notes (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references reports(id) on delete cascade,
  author_user_id uuid not null references auth.users(id),
  body text not null check (char_length(body) between 2 and 8000),
  created_at timestamptz not null default now()
);

create table if not exists admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role admin_role not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  report_id uuid references reports(id) on delete set null,
  actor_user_id uuid references auth.users(id),
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table report_people
  add column if not exists report_id uuid references reports(id) on delete cascade;
alter table report_people add column if not exists display_name text;
alter table report_people add column if not exists relationship text;
alter table report_people add column if not exists created_at timestamptz default now();

alter table report_attachments
  add column if not exists report_id uuid references reports(id) on delete cascade;
alter table report_attachments add column if not exists storage_path text;
alter table report_attachments add column if not exists file_name text;
alter table report_attachments add column if not exists content_type text;
alter table report_attachments add column if not exists byte_size bigint;
alter table report_attachments add column if not exists created_at timestamptz default now();

alter table report_messages
  add column if not exists report_id uuid references reports(id) on delete cascade;
alter table report_messages add column if not exists sender_type message_sender_type default 'reporter';
alter table report_messages add column if not exists author_user_id uuid references auth.users(id);
alter table report_messages add column if not exists body text;
alter table report_messages add column if not exists created_at timestamptz default now();

alter table report_status_history
  add column if not exists report_id uuid references reports(id) on delete cascade;
alter table report_status_history add column if not exists status report_status default 'NEW';
alter table report_status_history add column if not exists actor_type text default 'system';
alter table report_status_history add column if not exists actor_user_id uuid references auth.users(id);
alter table report_status_history add column if not exists reason text;
alter table report_status_history add column if not exists created_at timestamptz default now();

alter table internal_notes
  add column if not exists report_id uuid references reports(id) on delete cascade;
alter table internal_notes add column if not exists author_user_id uuid references auth.users(id);
alter table internal_notes add column if not exists body text;
alter table internal_notes add column if not exists created_at timestamptz default now();

alter table admin_users
  add column if not exists role admin_role default 'Investigator';
alter table admin_users add column if not exists active boolean default true;
alter table admin_users add column if not exists created_at timestamptz default now();

alter table audit_logs
  add column if not exists report_id uuid references reports(id) on delete set null;
alter table audit_logs add column if not exists actor_user_id uuid references auth.users(id);
alter table audit_logs add column if not exists action text;
alter table audit_logs add column if not exists metadata jsonb default '{}'::jsonb;
alter table audit_logs add column if not exists created_at timestamptz default now();

alter table reports
  add column if not exists case_id text;
alter table reports add column if not exists access_key_hash text;
alter table reports add column if not exists access_key_salt text;
alter table reports add column if not exists categories text[] default '{}'::text[];
alter table reports add column if not exists is_anonymous boolean default true;
alter table reports add column if not exists reporter_name text;
alter table reports add column if not exists reporter_email text;
alter table reports add column if not exists reporter_phone text;
alter table reports add column if not exists what_happened text;
alter table reports add column if not exists happened_at text;
alter table reports add column if not exists location text;
alter table reports add column if not exists involved_people text;
alter table reports add column if not exists witnesses text;
alter table reports add column if not exists ongoing text default 'I''m not sure';
alter table reports add column if not exists current_risk text default 'I''m not sure';
alter table reports add column if not exists immediate_danger text default 'No';
alter table reports add column if not exists status report_status default 'NEW';
alter table reports add column if not exists priority report_priority default 'NORMAL';
alter table reports add column if not exists safeguarding_required boolean default false;
alter table reports add column if not exists created_at timestamptz default now();
alter table reports add column if not exists updated_at timestamptz default now();

create index if not exists reports_status_idx on reports(status);
create index if not exists reports_priority_idx on reports(priority);
create index if not exists reports_created_at_idx on reports(created_at desc);
create unique index if not exists reports_case_id_unique_idx on reports(case_id) where case_id is not null;
create unique index if not exists report_attachments_storage_path_unique_idx on report_attachments(storage_path) where storage_path is not null;
create index if not exists report_messages_report_id_idx on report_messages(report_id, created_at);
create index if not exists audit_logs_report_id_idx on audit_logs(report_id, created_at desc);

create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists reports_set_updated_at on reports;
create trigger reports_set_updated_at before update on reports for each row execute function set_updated_at();

create or replace function prevent_audit_log_mutation()
returns trigger language plpgsql as $$
begin
  raise exception 'audit logs are immutable';
end $$;

drop trigger if exists audit_logs_no_update on audit_logs;
drop trigger if exists audit_logs_no_delete on audit_logs;
create trigger audit_logs_no_update before update on audit_logs for each row execute function prevent_audit_log_mutation();
create trigger audit_logs_no_delete before delete on audit_logs for each row execute function prevent_audit_log_mutation();

alter table reports enable row level security;
alter table report_people enable row level security;
alter table report_attachments enable row level security;
alter table report_messages enable row level security;
alter table report_status_history enable row level security;
alter table internal_notes enable row level security;
alter table admin_users enable row level security;
alter table audit_logs enable row level security;

create or replace function is_speakup_admin(allowed admin_role[])
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from admin_users
    where user_id = (select auth.uid())
      and active = true
      and role = any(allowed)
  );
$$;

revoke all on function is_speakup_admin(admin_role[]) from public;
grant execute on function is_speakup_admin(admin_role[]) to authenticated;

drop policy if exists "admins can read reports" on reports;
create policy "admins can read reports" on reports for select to authenticated
using (is_speakup_admin(array['Investigator','Safeguarding Officer','Compliance Officer','Administrator']::admin_role[]));

drop policy if exists "privileged admins can update reports" on reports;
create policy "privileged admins can update reports" on reports for update to authenticated
using (is_speakup_admin(array['Safeguarding Officer','Compliance Officer','Administrator']::admin_role[]))
with check (is_speakup_admin(array['Safeguarding Officer','Compliance Officer','Administrator']::admin_role[]));

drop policy if exists "admins can read messages" on report_messages;
create policy "admins can read messages" on report_messages for select to authenticated
using (is_speakup_admin(array['Investigator','Safeguarding Officer','Compliance Officer','Administrator']::admin_role[]));

drop policy if exists "admins can insert staff messages" on report_messages;
create policy "admins can insert staff messages" on report_messages for insert to authenticated
with check (sender_type = 'staff' and is_speakup_admin(array['Investigator','Safeguarding Officer','Compliance Officer','Administrator']::admin_role[]));

drop policy if exists "admins can read attachments" on report_attachments;
create policy "admins can read attachments" on report_attachments for select to authenticated
using (is_speakup_admin(array['Investigator','Safeguarding Officer','Compliance Officer','Administrator']::admin_role[]));

drop policy if exists "admins can read status history" on report_status_history;
create policy "admins can read status history" on report_status_history for select to authenticated
using (is_speakup_admin(array['Investigator','Safeguarding Officer','Compliance Officer','Administrator']::admin_role[]));

drop policy if exists "admins can insert status history" on report_status_history;
create policy "admins can insert status history" on report_status_history for insert to authenticated
with check (is_speakup_admin(array['Investigator','Safeguarding Officer','Compliance Officer','Administrator']::admin_role[]));

drop policy if exists "admins can manage notes" on internal_notes;
create policy "admins can manage notes" on internal_notes for all to authenticated
using (is_speakup_admin(array['Investigator','Safeguarding Officer','Compliance Officer','Administrator']::admin_role[]))
with check (is_speakup_admin(array['Investigator','Safeguarding Officer','Compliance Officer','Administrator']::admin_role[]));

drop policy if exists "admins can read audit logs" on audit_logs;
create policy "admins can read audit logs" on audit_logs for select to authenticated
using (is_speakup_admin(array['Compliance Officer','Administrator']::admin_role[]));

drop policy if exists "admins can read admin users" on admin_users;
create policy "admins can read admin users" on admin_users for select to authenticated
using ((select auth.uid()) = user_id or is_speakup_admin(array['Administrator']::admin_role[]));

drop policy if exists "administrators manage admin users" on admin_users;
create policy "administrators manage admin users" on admin_users for all to authenticated
using (is_speakup_admin(array['Administrator']::admin_role[]))
with check (is_speakup_admin(array['Administrator']::admin_role[]));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'report-evidence',
  'report-evidence',
  false,
  26214400,
  array['image/jpeg','image/png','image/webp','application/pdf','text/plain','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','video/mp4','audio/mpeg','audio/wav']
)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admins can read evidence objects" on storage.objects;
create policy "admins can read evidence objects" on storage.objects for select to authenticated
using (bucket_id = 'report-evidence' and is_speakup_admin(array['Investigator','Safeguarding Officer','Compliance Officer','Administrator']::admin_role[]));

grant usage on schema public to anon, authenticated;
grant select on reports, report_messages, report_status_history to authenticated;
grant select, insert on internal_notes to authenticated;
grant select on report_attachments, audit_logs, admin_users to authenticated;
