create table public.competitions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (length(slug) <= 200 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  event text not null,
  due_at timestamptz not null check (isfinite(due_at)),
  about text not null default '',
  guidebook_url text,
  register_href text check (btrim(register_href) <> '')
);

create table public.competition_registrations (
  competition_id uuid not null references public.competitions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (competition_id, user_id)
);

create index competition_registrations_user_id_idx on public.competition_registrations (user_id);

alter table public.competitions enable row level security;
alter table public.competition_registrations enable row level security;

revoke all on public.competitions, public.competition_registrations from anon, authenticated;
grant select, insert, update, delete on public.competitions, public.competition_registrations
  to authenticated, service_role;

create policy "Authenticated users can view competitions"
  on public.competitions for select to authenticated
  using (true);

create policy "Admins can manage competitions"
  on public.competitions for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Participants can view their competition registrations"
  on public.competition_registrations for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Participants can register themselves for open competitions"
  on public.competition_registrations for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.competitions
      where id = competition_id
        and due_at > statement_timestamp()
        and register_href is not null
    )
  );

create policy "Admins can manage competition registrations"
  on public.competition_registrations for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
