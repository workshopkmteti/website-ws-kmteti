-- Team Match tables, member capacity enforcement, and Row-Level Security (RLS)

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 3 and 40),
  code text not null unique check (code ~ '^[A-Z]{3}[0-9]{3}$'),
  leader_id uuid not null unique references public.profiles (id) on delete cascade,
  leader_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists teams_name_lower_unique_idx
  on public.teams (lower(name));

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('leader', 'member')),
  display_name text not null default '',
  joined_at timestamptz not null default now(),
  unique (team_id, user_id)
);

create index if not exists team_members_team_id_idx
  on public.team_members (team_id);

-- Enforce max 3 active members per team (1 leader + 2 members) with row lock
create or replace function public.enforce_team_member_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  member_count int;
begin
  perform 1 from public.teams where id = new.team_id for update;

  select count(*)
    into member_count
    from public.team_members
   where team_id = new.team_id;

  if member_count >= 3 then
    raise exception 'This team is already full.' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_team_member_limit on public.team_members;
create trigger trg_enforce_team_member_limit
  before insert on public.team_members
  for each row execute function public.enforce_team_member_limit();

-- Automatically register the team leader as an active member in team_members
create or replace function public.add_team_leader_as_member()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.team_members (team_id, user_id, role, display_name)
  values (new.id, new.leader_id, 'leader', new.leader_name)
  on conflict (team_id, user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_add_team_leader_as_member on public.teams;
create trigger trg_add_team_leader_as_member
  after insert on public.teams
  for each row execute function public.add_team_leader_as_member();

-- Prevent members from altering team_id, user_id, or role on update
create or replace function public.protect_team_membership_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (new.team_id is distinct from old.team_id
      or new.user_id is distinct from old.user_id
      or new.role is distinct from old.role)
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Cannot modify immutable team membership fields';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_team_membership_fields on public.team_members;
create trigger trg_protect_team_membership_fields
  before update on public.team_members
  for each row execute function public.protect_team_membership_fields();

alter table public.teams enable row level security;
alter table public.team_members enable row level security;

create policy "Authenticated users can view teams"
  on public.teams for select
  using (auth.role() = 'authenticated' or public.is_admin());

create policy "Users can create own team"
  on public.teams for insert
  with check (auth.uid() = leader_id);

create policy "Team leaders and admins can update team"
  on public.teams for update
  using (auth.uid() = leader_id or public.is_admin())
  with check (auth.uid() = leader_id or public.is_admin());

create policy "Team leaders and admins can delete team"
  on public.teams for delete
  using (auth.uid() = leader_id or public.is_admin());

create policy "Authenticated users can view team members"
  on public.team_members for select
  using (auth.role() = 'authenticated' or public.is_admin());

create policy "Users can join a team as themselves"
  on public.team_members for insert
  with check (
    auth.uid() = user_id
    and (
      role = 'member'
      or exists (
        select 1 from public.teams t
        where t.id = team_id and t.leader_id = auth.uid()
      )
    )
  );

create policy "Members and team leaders can update team member names"
  on public.team_members for update
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.teams t
      where t.id = team_id and t.leader_id = auth.uid()
    )
    or public.is_admin()
  )
  with check (
    auth.uid() = user_id
    or exists (
      select 1 from public.teams t
      where t.id = team_id and t.leader_id = auth.uid()
    )
    or public.is_admin()
  );

create policy "Users can leave team or leader can remove members"
  on public.team_members for delete
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.teams t
      where t.id = team_id and t.leader_id = auth.uid()
    )
    or public.is_admin()
  );
