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
  id uuid primary key default gen_random_uuid()
);

create table if not exists report_people (
  id uuid primary key default gen_random_uuid()
);

create table if not exists report_attachments (
  id uuid primary key default gen_random_uuid()
);

create table if not exists report_messages (
  id uuid primary key default gen_random_uuid()
);

create table if not exists report_status_history (
  id uuid primary key default gen_random_uuid()
);

create table if not exists internal_notes (
  id uuid primary key default gen_random_uuid()
);

create table if not exists admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid()
);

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

create index if not exists reports_status_idx on reports(status);
create index if not exists reports_priority_idx on reports(priority);
create index if not exists reports_created_at_idx on reports(created_at desc);
create unique index if not exists reports_case_id_unique_idx on reports(case_id) where case_id is not null;
create unique index if not exists report_attachments_storage_path_unique_idx on report_attachments(storage_path) where storage_path is not null;
create index if not exists report_messages_report_id_idx on report_messages(report_id, created_at);
create index if not exists audit_logs_report_id_idx on audit_logs(report_id, created_at desc);
