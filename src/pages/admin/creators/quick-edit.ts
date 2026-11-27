/**
 * The CRM list's quick edit: saves one creator's handles, follower counts,
 * status and gifting, and returns their updated table row. The middleware
 * has already sent anyone signed out away; this checks they're on the team,
 * and the database function checks again. Astro refuses cross-site posts.
 *
 * Moving a creator into Approved here does what the creator page does: the
 * team gets the New Creator Showcase email if they qualify. The welcome
 * email stays a tick box on the creator page, so a quick edit never emails
 * a creator.
 */
import type { APIRoute } from 'astro';
import { agency } from '../../../agency/config';
import { crm } from '../../../agency/crm';
import { isAdmin } from '../../../system/crm/supabase';
import { getCreator } from '../../../system/crm/server';
import { sendShowcase } from '../../../system/crm/emails';
import { toRow } from '../../../system/crm/query';
import type { Creator } from '../../../system/crm/types';
import { fieldErrorsFrom, quickEditSchema } from '../../../system/crm/validation';

export const prerender = false;

const FIELDS = [
  'instagram_url', 'instagram_followers', 'tiktok_url', 'tiktok_followers', 'youtube_url', 'youtube_followers',
  'join_gifting_network', 'application_status',
];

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

  const parsed = quickEditSchema.safeParse(Object.fromEntries(FIELDS.map((k) => [k, String(body.values?.[k] ?? '')])));
  if (!parsed.success) return json({ ok: false, message: 'Check the highlighted boxes.', fieldErrors: fieldErrorsFrom(parsed.error) }, 422);

  // Read first, so the showcase email goes only on the move into Approved.
  const before = await getCreator(supabase, id);
  if (!before) return json({ ok: false, message: 'Couldn\'t find this creator.' }, 404);

  const v = parsed.data;
  const { data, error } = await supabase.rpc('admin_quick_update', {
    p_id: id,
    p_instagram_url: v.instagram_url ?? null,
    p_instagram_followers: v.instagram_followers ?? null,
    p_tiktok_url: v.tiktok_url ?? null,
    p_tiktok_followers: v.tiktok_followers ?? null,
    p_youtube_url: v.youtube_url ?? null,
    p_youtube_followers: v.youtube_followers ?? null,
    p_join_gifting_network: v.join_gifting_network,
    p_status: v.application_status,
  });
  const creator = (data as Creator[] | null)?.[0];
  if (error || !creator) {
    console.error('quick edit failed', error?.code, error?.message);
    return json({ ok: false, message: error?.code === '42501' ? 'You don\'t have permission to do that.' : 'Couldn\'t save. Please try again.' }, 500);
  }

  if (creator.application_status === 'approved' && before.application_status !== 'approved') {
    const env = (name: string) => (import.meta.env[name] as string | undefined) || process.env[name];
    await sendShowcase(crm, agency.name, agency.site.url, env('RESEND_API_KEY'), creator);
  }
  return json({ ok: true, row: toRow(creator, crm) });
};
