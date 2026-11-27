-- Quick edit, wider (27 November 2026).
--
-- The CRM list's quick edit also sets a creator's status and whether they're
-- in the gifting network, besides their handles and follower counts. Gifting
-- is the creator's consent to share their details with brands: the team turns
-- it on only when the creator has asked them to. Admins only. Replaces
-- admin_update_socials from the migration before.
-- Safe to run again.

drop function if exists public.admin_update_socials(uuid, text, integer, text, integer, text, integer);

create or replace function public.admin_quick_update(
  p_id uuid,
  p_instagram_url text,
  p_instagram_followers integer,
  p_tiktok_url text,
  p_tiktok_followers integer,
  p_youtube_url text,
  p_youtube_followers integer,
  p_join_gifting_network boolean,
  p_status public.application_status
)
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
       set instagram_url = nullif(btrim(p_instagram_url), ''),
           instagram_followers = p_instagram_followers,
           tiktok_url = nullif(btrim(p_tiktok_url), ''),
           tiktok_followers = p_tiktok_followers,
           youtube_url = nullif(btrim(p_youtube_url), ''),
           youtube_followers = p_youtube_followers,
           join_gifting_network = p_join_gifting_network,
           application_status = p_status
     where id = p_id
    returning *;
  if not found then
    raise exception 'Creator not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.admin_quick_update(uuid, text, integer, text, integer, text, integer, boolean, public.application_status) from public, anon;
grant execute on function public.admin_quick_update(uuid, text, integer, text, integer, text, integer, boolean, public.application_status) to authenticated;
