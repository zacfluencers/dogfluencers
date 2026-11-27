/**
 * The CRM list's quick edit: saves one creator's handles and follower counts
 * and returns their updated table row. The middleware has already sent anyone
 * signed out away; this checks they're on the team, and the database
 * function checks again. Astro refuses cross-site posts.
 */
import type { APIRoute } from 'astro';
import { crm } from '../../../agency/crm';
import { isAdmin } from '../../../system/crm/supabase';
import { toRow } from '../../../system/crm/query';
import type { Creator } from '../../../system/crm/types';
import { fieldErrorsFrom, quickSocialsSchema } from '../../../system/crm/validation';

export const prerender = false;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' } });

export const POST: APIRoute = async ({ request, locals }) => {
  const supabase = locals.session?.supabase;
  if (!supabase || !(await isAdmin(supabase))) return json({ ok: false, message: 'Your login has ended. Refresh the page and log in again.' }, 403);

  let body: { id?: unknown; values?: Record<string, unknown> };
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, message: 'Couldn\'t read that. Please try again.' }, 400);
  }
  const id = typeof body.id === 'string' && /^[0-9a-f-]{36}$/i.test(body.id) ? body.id : null;
  if (!id) return json({ ok: false, message: 'Couldn\'t find this creator.' }, 400);

  const input = Object.fromEntries(
    ['instagram_url', 'instagram_followers', 'tiktok_url', 'tiktok_followers', 'youtube_url', 'youtube_followers'].map((k) => [k, String(body.values?.[k] ?? '')]),
  );
  const parsed = quickSocialsSchema.safeParse(input);
  if (!parsed.success) return json({ ok: false, message: 'Check the highlighted boxes.', fieldErrors: fieldErrorsFrom(parsed.error) }, 422);

  const v = parsed.data;
  const { data, error } = await supabase.rpc('admin_update_socials', {
    p_id: id,
    p_instagram_url: v.instagram_url ?? null,
    p_instagram_followers: v.instagram_followers ?? null,
    p_tiktok_url: v.tiktok_url ?? null,
    p_tiktok_followers: v.tiktok_followers ?? null,
    p_youtube_url: v.youtube_url ?? null,
    p_youtube_followers: v.youtube_followers ?? null,
  });
  const creator = (data as Creator[] | null)?.[0];
  if (error || !creator) {
    console.error('quick edit failed', error?.code, error?.message);
    return json({ ok: false, message: error?.code === '42501' ? 'You don\'t have permission to do that.' : 'Couldn\'t save. Please try again.' }, 500);
  }
  return json({ ok: true, row: toRow(creator, crm) });
};
