alter table public.admin_logs
  add column status text not null default 'legacy'
    check (status in ('legacy', 'running', 'succeeded', 'failed')),
  add column started_at timestamptz,
  add column completed_at timestamptz;

-- Only a server-verified backup may authorize deletion.
drop policy "Only admins can access admin logs" on public.admin_logs;
create policy "Admins can read admin logs"
  on public.admin_logs for select to authenticated
  using (public.is_admin());

create index admin_logs_successful_backup_idx
  on public.admin_logs (completed_at desc)
  where action_type = 'backup' and status = 'succeeded';

create function public.begin_admin_backup_operation(
  p_key text,
  p_actor uuid,
  p_action text,
  p_target text
) returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  operation public.admin_logs;
  current_time_at_claim timestamptz := pg_catalog.clock_timestamp();
begin
  if not (
    (p_action = 'backup' and p_target = 'all') or
    (p_action = 'delete' and p_target in (
      'registrations', 'attendance_records', 'materials', 'final_projects', 'payment_proofs'
    ))
  ) then
    raise exception 'Jenis operasi tidak valid.';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(734214023);

  select * into operation from public.admin_logs where idempotency_key = p_key;
  if found then
    if operation.action_type <> p_action or operation.target <> p_target or operation.actor_id is distinct from p_actor then
      raise exception 'Kunci operasi sudah digunakan.';
    end if;

    if operation.status in ('succeeded', 'legacy') then
      return to_jsonb(operation);
    end if;
  end if;

  -- The lease exceeds the route's maximum execution time.
  update public.admin_logs
     set status = 'failed', completed_at = current_time_at_claim
   where status = 'running' and started_at <= current_time_at_claim - interval '10 minutes';

  if exists (select 1 from public.admin_logs where status = 'running') then
    raise exception 'Operasi backup atau hapus lain sedang berjalan.';
  end if;

  if p_action = 'delete' and not exists (
    select 1 from public.admin_logs
    where action_type = 'backup' and status = 'succeeded'
      and completed_at > current_time_at_claim - interval '24 hours'
  ) then
    raise exception 'Penghapusan membutuhkan backup sukses dalam 24 jam terakhir.';
  end if;

  insert into public.admin_logs (idempotency_key, action_type, target, actor_id, status, started_at)
  values (p_key, p_action, p_target, p_actor, 'running', current_time_at_claim)
  on conflict (idempotency_key) do update
     set status = 'running', started_at = excluded.started_at, completed_at = null
  returning * into operation;

  if p_action = 'delete' and p_target <> 'payment_proofs' then
    case p_target
      when 'attendance_records' then delete from public.attendance_records where true;
      when 'final_projects' then delete from public.final_projects where true;
      when 'materials' then delete from public.materials where true;
      when 'registrations' then delete from public.registrations where true;
    end case;

    update public.admin_logs
       set status = 'succeeded', completed_at = pg_catalog.clock_timestamp()
     where id = operation.id
    returning * into operation;
  end if;

  return to_jsonb(operation);
end;
$$;

revoke execute on function public.begin_admin_backup_operation(text, uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.begin_admin_backup_operation(text, uuid, text, text)
  to service_role;
