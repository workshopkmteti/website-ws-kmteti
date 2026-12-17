-- Rejection reason, refund notification marker and email delivery log
alter table public.registrations
  add column if not exists rejection_reason text,
  add column if not exists refund_notified_at timestamptz;

create table if not exists public.email_logs (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid references public.registrations (id) on delete set null,
  recipient_email text not null,
  template text not null check (template in ('registration_confirmed', 'payment_rejected', 'refund_and_certificate')),
  status text not null check (status in ('sent', 'failed')),
  error_message text,
  created_at timestamptz not null default now()
);

alter table public.email_logs enable row level security;

create policy "Only admins can access email logs"
  on public.email_logs for all
  using (public.is_admin())
  with check (public.is_admin());

-- A participant may only create a pending registration without refund data
drop policy if exists "Users can insert own registrations" on public.registrations;
create policy "Users can insert own pending registrations"
  on public.registrations for insert
  with check (
    auth.uid() = user_id
    and payment_status = 'pending'
    and refund_proof_path is null
    and rejection_reason is null
  );

-- One active registration per participant and program; a rejected one may be resubmitted
create unique index if not exists registrations_active_user_program_key
  on public.registrations (user_id, program_title)
  where payment_status in ('pending', 'approved');

-- Final project: only approved participants may submit, and they may edit their own submission
drop policy if exists "Users can upsert own final project" on public.final_projects;
create policy "Approved participants can submit final project"
  on public.final_projects for insert
  with check (
    exists (
      select 1 from public.registrations r
      where r.id = registration_id and r.user_id = auth.uid() and r.payment_status = 'approved'
    )
  );

create policy "Approved participants can edit own final project"
  on public.final_projects for update
  using (
    exists (
      select 1 from public.registrations r
      where r.id = registration_id and r.user_id = auth.uid() and r.payment_status = 'approved'
    )
  )
  with check (
    exists (
      select 1 from public.registrations r
      where r.id = registration_id and r.user_id = auth.uid() and r.payment_status = 'approved'
    )
  );

-- Materials are only visible to approved participants of the same program, and to admins
drop policy if exists "Authenticated users can view materials" on public.materials;
create policy "Approved participants and admins can view materials"
  on public.materials for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.registrations r
      where r.user_id = auth.uid()
        and r.payment_status = 'approved'
        and r.program_title = materials.program_title
    )
  );

-- Private storage buckets with server-side size and type limits (1 MB images)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('commitment_proofs', 'commitment_proofs', false, 1048576, array['image/jpeg', 'image/png', 'image/webp']),
  ('refund_proofs', 'refund_proofs', false, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
