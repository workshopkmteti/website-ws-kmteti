-- Keep invitations available to the server-side confirmation flow.
revoke select on public.programs from public, anon, authenticated;
grant select (id, slug, tag, title, description, schedule, prerequisites, is_open, created_at)
  on public.programs to anon, authenticated;

alter table public.programs
  add column label text generated always as (tag || ' - ' || title) stored unique;

-- Legacy schedules may predate the program catalog.
alter table public.session_schedules
  add constraint session_schedules_program_label_fkey
    foreign key (program_title) references public.programs (label)
    on update cascade on delete restrict not valid,
  add constraint session_schedules_time_order_check
    check (end_time > start_time) not valid;

create function public.sync_program_content_references()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if exists (select 1 from public.registrations where program_title = old.label)
      or exists (select 1 from public.materials where program_title = old.label)
      or exists (select 1 from public.assignments where program_title = old.label)
    then
      raise foreign_key_violation using message = 'Program is referenced by registrations, materials or assignments';
    end if;
    return old;
  end if;

  if old.label is distinct from new.label then
    update public.registrations set program_title = new.label where program_title = old.label;
    update public.materials set program_title = new.label where program_title = old.label;
    update public.assignments set program_title = new.label where program_title = old.label;
  end if;
  return new;
end;
$$;

create trigger sync_program_content_references
  after update of tag, title or delete on public.programs
  for each row execute function public.sync_program_content_references();
