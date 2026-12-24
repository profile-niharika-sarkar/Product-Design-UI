/** The public enquiry endpoint. No sign-in, so it limits, validates and reveals nothing about existing leads. */
import { createHmac } from 'node:crypto';
import E from '../src/core/errors.js';
import { validateEnquiry, newReference, CONSENT_VERSION } from '../src/enquiry/schema.js';
import { enquiryData } from '../src/enquiry/summary.js';

export function createEnquiries({ env, db, workspaces }) {
  const live = () => !env.missing.length && !!env.enquiry.workspaceId;

  async function submit(ctx, body) {
    if (!live()) throw new E.NudgeError('NETWORK', 'Enquiries are not switched on yet.');
    const reference = newReference();
    if (body.website) return { ok: true, reference };            // honeypot: people never see this box, bots fill it
    const { ok, errors, value } = validateEnquiry(body);
    if (!ok) throw E.validation('Please check the highlighted fields.', { fields: errors });

    // Vercel sets this header itself. Only a keyed hash of the address is stored.
    const ip = (ctx.request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
    const ipHash = createHmac('sha256', env.secretKey).update(ip).digest('hex');
    const workspaceId = env.enquiry.workspaceId;
    const { data: allowed, error } = await db().rpc('reserve_enquiry', { p_workspace: workspaceId, p_reference: reference, p_ip_hash: ipHash, p_consent_version: CONSENT_VERSION });
    if (error) throw new Error('reserve_enquiry: ' + error.message);
    if (!allowed) throw new E.NudgeError('RATE_LIMITED', 'Too many enquiries just now. Please try again in an hour.');

    try {
      const saved = await workspaces.transact({ workspaceId }, run => run.engine.enquire(enquiryData(value, reference)));
      if (!saved) throw new Error('ENQUIRY_WORKSPACE_ID does not match a workspace');
    } catch (e) {
      await db().from('enquiries').delete().eq('reference', reference);   // nothing was saved, so it must not count
      throw e;
    }
    return { ok: true, reference };
  }

  return { submit, info: () => ({ live: live(), whatsapp: env.enquiry.whatsappNumber || null }) };
}
