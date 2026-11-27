-- Full edit from a creator's CRM page (27 November 2026).
--
-- The team's version of the creator's profile form. Changes only the fields
-- the form sends (a key missing from p_profile leaves its column alone, so an
-- agency that doesn't ask about sizes never clears them), and never the email
-- (the login), the status or the team's notes, which have their own controls.
-- Gifting is the creator's consent: the team turns it on only when asked.
-- Values arrive already checked and normalised by the site. Admins only.
-- Safe to run again.

create or replace function public.admin_update_profile(p_id uuid, p_profile jsonb)
returns setof public.creators
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Not authorised' using errcode = '42501';
  end if;
  if jsonb_typeof(p_profile) is distinct from 'object' then
    raise exception 'Profile must be an object' using errcode = '22023';
  end if;
  return query
    update public.creators c
       set first_name = case when p_profile ? 'first_name' then p_profile->>'first_name' else c.first_name end,
           last_name = case when p_profile ? 'last_name' then p_profile->>'last_name' else c.last_name end,
           phone = case when p_profile ? 'phone' then p_profile->>'phone' else c.phone end,
           address_line_1 = case when p_profile ? 'address_line_1' then p_profile->>'address_line_1' else c.address_line_1 end,
           address_line_2 = case when p_profile ? 'address_line_2' then p_profile->>'address_line_2' else c.address_line_2 end,
           town = case when p_profile ? 'town' then p_profile->>'town' else c.town end,
           county = case when p_profile ? 'county' then p_profile->>'county' else c.county end,
           postcode = case when p_profile ? 'postcode' then p_profile->>'postcode' else c.postcode end,
           country = case when p_profile ? 'country' then p_profile->>'country' else c.country end,
           gender = case when p_profile ? 'gender' then p_profile->>'gender' else c.gender end,
           date_of_birth = case when p_profile ? 'date_of_birth' then (p_profile->>'date_of_birth')::date else c.date_of_birth end,
           clothing_size = case when p_profile ? 'clothing_size' then p_profile->>'clothing_size' else c.clothing_size end,
           trouser_size = case when p_profile ? 'trouser_size' then p_profile->>'trouser_size' else c.trouser_size end,
           shoe_size = case when p_profile ? 'shoe_size' then p_profile->>'shoe_size' else c.shoe_size end,
           dietary_requirements = case when p_profile ? 'dietary_requirements' then p_profile->>'dietary_requirements' else c.dietary_requirements end,
           allergies = case when p_profile ? 'allergies' then p_profile->>'allergies' else c.allergies end,
           instagram_url = case when p_profile ? 'instagram_url' then p_profile->>'instagram_url' else c.instagram_url end,
           instagram_followers = case when p_profile ? 'instagram_followers' then (p_profile->>'instagram_followers')::integer else c.instagram_followers end,
           tiktok_url = case when p_profile ? 'tiktok_url' then p_profile->>'tiktok_url' else c.tiktok_url end,
           tiktok_followers = case when p_profile ? 'tiktok_followers' then (p_profile->>'tiktok_followers')::integer else c.tiktok_followers end,
           youtube_url = case when p_profile ? 'youtube_url' then p_profile->>'youtube_url' else c.youtube_url end,
           youtube_followers = case when p_profile ? 'youtube_followers' then (p_profile->>'youtube_followers')::integer else c.youtube_followers end,
           rate_per_post = case when p_profile ? 'rate_per_post' then (p_profile->>'rate_per_post')::numeric else c.rate_per_post end,
           join_gifting_network = case when p_profile ? 'join_gifting_network' then coalesce((p_profile->>'join_gifting_network')::boolean, c.join_gifting_network) else c.join_gifting_network end,
           additional_notes = case when p_profile ? 'additional_notes' then p_profile->>'additional_notes' else c.additional_notes end,
           details = case when jsonb_typeof(p_profile->'details') = 'object' then p_profile->'details' else c.details end
     where c.id = p_id
    returning c.*;
  if not found then
    raise exception 'Creator not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.admin_update_profile(uuid, jsonb) from public, anon;
grant execute on function public.admin_update_profile(uuid, jsonb) to authenticated;
