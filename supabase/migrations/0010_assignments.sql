create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  program_title text not null,
  title text not null,
  instruction text not null,
  opened_at timestamptz not null,
  due_at timestamptz not null check (due_at > opened_at),
  attachment_url text,
  created_at timestamptz not null default now()
);

create index assignments_program_title_idx on public.assignments (program_title);

create table public.assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  registration_id uuid not null references public.registrations (id) on delete cascade,
  submission_url text not null check (
    submission_url ~* '^https?://(drive\.google\.com|docs\.google\.com|(www\.)?youtube\.com|youtu\.be|(www\.)?github\.com)(:[0-9]+)?([/?#]|$)'
  ),
  grade numeric,
  feedback text,
  graded_at timestamptz,
  graded_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (assignment_id, registration_id)
);

create index assignment_submissions_registration_id_idx
  on public.assignment_submissions (registration_id);

alter table public.assignments enable row level security;
alter table public.assignment_submissions enable row level security;

create policy "Admins can manage assignments"
  on public.assignments for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Approved participants can view program assignments"
  on public.assignments for select to authenticated
  using (
    exists (
      select 1 from public.registrations r
      where r.program_title = assignments.program_title
        and r.user_id = (select auth.uid())
        and r.payment_status = 'approved'
    )
  );

create policy "Admins can manage assignment submissions"
  on public.assignment_submissions for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Approved participants can view own assignment submissions"
  on public.assignment_submissions for select to authenticated
  using (
    exists (
      select 1 from public.registrations r
      join public.assignments a on a.program_title = r.program_title
      where a.id = assignment_submissions.assignment_id
        and r.id = assignment_submissions.registration_id
        and r.user_id = (select auth.uid())
        and r.payment_status = 'approved'
    )
  );

create policy "Approved participants can submit open assignments"
  on public.assignment_submissions for insert to authenticated
  with check (
    grade is null and feedback is null and graded_at is null and graded_by is null
    and exists (
      select 1 from public.registrations r
      join public.assignments a on a.program_title = r.program_title
      where a.id = assignment_submissions.assignment_id
        and r.id = assignment_submissions.registration_id
        and r.user_id = (select auth.uid())
        and r.payment_status = 'approved'
        and a.opened_at <= clock_timestamp() and clock_timestamp() < a.due_at
    )
  );

create policy "Approved participants can edit open assignment submissions"
  on public.assignment_submissions for update to authenticated
  using (
    exists (
      select 1 from public.registrations r
      join public.assignments a on a.program_title = r.program_title
      where a.id = assignment_submissions.assignment_id
        and r.id = assignment_submissions.registration_id
        and r.user_id = (select auth.uid())
        and r.payment_status = 'approved'
        and a.opened_at <= clock_timestamp() and clock_timestamp() < a.due_at
    )
  );

create function public.guard_assignment_submission()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.updated_at := clock_timestamp();
    return new;
  end if;

  -- RLS grants access to rows. Participant updates may only change the link.
  if current_user = 'authenticated' and not public.is_admin() and (
    new.id is distinct from old.id
    or new.assignment_id is distinct from old.assignment_id
    or new.registration_id is distinct from old.registration_id
    or new.grade is distinct from old.grade
    or new.feedback is distinct from old.feedback
    or new.graded_at is distinct from old.graded_at
    or new.graded_by is distinct from old.graded_by
  ) then
    raise exception 'Only administrators can change assignment submission details'
      using errcode = '42501';
  end if;

  if new.submission_url is distinct from old.submission_url then
    new.updated_at := clock_timestamp();
  else
    new.updated_at := old.updated_at;
  end if;

  return new;
end;
$$;

create trigger guard_assignment_submission
  before insert or update on public.assignment_submissions
  for each row execute function public.guard_assignment_submission();
