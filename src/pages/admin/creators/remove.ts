/**
 * The CRM list's Remove button (in quick edit): deletes one creator for good.
 * The middleware has already sent anyone signed out away; this checks they're
 * on the team, and the database checks again when the creator is read.
 */
import type { APIRoute } from 'astro';
import { agency } from '../../../agency/config';
import { isAdmin } from '../../../system/crm/supabase';
import { removeCreator } from '../../../system/crm/server';

export const prerender = false;

const env = (name: string) => (import.meta.env[name] as string | undefined) || process.env[name];

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' } });

export const POST: APIRoute = async ({ request, locals }) => {
  const supabase = locals.session?.supabase;
  if (!supabase || !(await isAdmin(supabase))) return json({ ok: false, message: 'Your login has ended. Refresh the page and log in again.' }, 403);

  // JSON only: a form on another site can't send it.
  if (!request.headers.get('content-type')?.startsWith('application/json')) return json({ ok: false, message: 'Couldn\'t read that. Please try again.' }, 415);
  const body = (await request.json().catch(() => null)) as { id?: unknown } | null;
  const id = typeof body?.id === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(body.id) ? body.id : null;
  if (!id) return json({ ok: false, message: 'Couldn\'t find this creator.' }, 400);

  const apiKey = env('MAILCHIMP_API_KEY');
  const audienceId = env('MAILCHIMP_AUDIENCE_ID');
  // String(): Astro inlines a build-time "true" as the boolean true.
  const mailchimp = apiKey && audienceId && String(env('MAILCHIMP_SYNC_ENABLED')) === 'true'
    ? { apiKey: String(apiKey), audienceId: String(audienceId), audienceTag: agency.name }
    : undefined;

  const result = await removeCreator(supabase, id, mailchimp);
  return json(result, result.ok ? 200 : 409);
};
