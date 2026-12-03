-- The team can change a creator's email (3 December 2026).
--
-- Changes the email on the creator's record only. The site changes their
-- login to match straight after (with the service role, which only the
-- server holds) and puts this back if that fails, so the two never drift.
-- Admins only. The email column is unique: another creator's address is
-- refused with 23505.
-- Safe to run again.

create or replace function public.admin_update_email(p_id uuid, p_email text)
returns setof public.creators
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Not authorised' using errcode = '42501';
  end if;
  return query
    update public.creators
       set email = lower(btrim(p_email))
     where id = p_id
    returning *;
  if not found then
    raise exception 'Creator not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.admin_update_email(uuid, text) from public, anon;
grant execute on function public.admin_update_email(uuid, text) to authenticated;
