-- Session schedule shown on the participant dashboard
create table if not exists public.session_schedules (
  id uuid primary key default gen_random_uuid(),
  program_title text not null,
  session_number int not null check (session_number between 1 and 6),
  title text not null,
  session_date date not null,
  start_time time not null,
  end_time time not null,
  mode text not null default 'Online' check (mode in ('Online', 'Offline')),
  meet_url text not null default '',
  created_at timestamptz not null default now(),
  unique (program_title, session_number)
);

alter table public.session_schedules enable row level security;

create policy "Authenticated users can view session schedules"
  on public.session_schedules for select
  using (auth.role() = 'authenticated');

create policy "Only admins can manage session schedules"
  on public.session_schedules for all
  using (public.is_admin())
  with check (public.is_admin());

-- Announcements shown on the participant dashboard
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null default '',
  created_at timestamptz not null default now()
);

alter table public.announcements enable row level security;

create policy "Authenticated users can view announcements"
  on public.announcements for select
  using (auth.role() = 'authenticated');

create policy "Only admins can manage announcements"
  on public.announcements for all
  using (public.is_admin())
  with check (public.is_admin());
