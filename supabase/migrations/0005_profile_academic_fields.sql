alter table public.profiles
  add column if not exists university text not null default '',
  add column if not exists major text not null default '',
  add column if not exists batch text not null default '';
