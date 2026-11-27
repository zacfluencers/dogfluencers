-- Quick edit in the CRM list (27 November 2026).
--
-- The team can correct a creator's handles and follower counts straight from
-- the table, without opening their page. Only these six columns change, and
-- only for someone in public.admins. The values arrive already checked and
-- normalised by the site (full profile links, whole numbers).
-- Safe to run again.

create or replace function public.admin_update_socials(
  p_id uuid,
  p_instagram_url text,
  p_instagram_followers integer,
  p_tiktok_url text,
  p_tiktok_followers integer,
  p_youtube_url text,
  p_youtube_followers integer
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
           youtube_followers = p_youtube_followers
     where id = p_id
    returning *;
  if not found then
    raise exception 'Creator not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.admin_update_socials(uuid, text, integer, text, integer, text, integer) from public, anon;
grant execute on function public.admin_update_socials(uuid, text, integer, text, integer, text, integer) to authenticated;
