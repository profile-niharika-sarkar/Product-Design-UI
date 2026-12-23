/** WhatsApp Cloud API: signature checks, reading webhooks, sending text (with an optional template fallback). */
import { createHmac, timingSafeEqual } from 'node:crypto';

export const safeEqual = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length > 0 && x.length === y.length && timingSafeEqual(x, y); };

export function createWhatsApp(cfg, fetchImpl = fetch) {
  const ready = !!(cfg.token && cfg.phoneNumberId && cfg.appSecret && cfg.verifyToken && cfg.workspaceId);
  const post = async body => {
    const res = await fetchImpl(`${cfg.graphUrl}/${cfg.phoneNumberId}/messages`, {
      method: 'POST', headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ messaging_product: 'whatsapp', ...body }), signal: AbortSignal.timeout(10_000),
    });
    return { status: res.status, json: await res.json().catch(() => ({})) };
  };
  async function send(phone, text) {
    const to = phone.replace(/\D/g, '');
    try {
      let r = await post({ to, type: 'text', text: { body: text, preview_url: false } });
      const outside = x => x.json.error && x.json.error.code === 131047;   // more than 24h since they last wrote to us
      if (outside(r) && cfg.template) {
        // Template variables may not contain line breaks.
        const param = text.replace(/\s*\n\s*/g, ' · ').slice(0, 1000);
        r = await post({ to, type: 'template', template: { name: cfg.template, language: { code: cfg.templateLang }, components: [{ type: 'body', parameters: [{ type: 'text', text: param }] }] } });
      }
      if (r.status < 300 && r.json.messages) return { ok: true, id: r.json.messages[0].id };
      const err = r.json.error || {};
      const msg = outside(r) ? 'Not sent: they have not messaged this number in the last 24 hours.' : err.message || `WhatsApp returned ${r.status}`;
      return { ok: false, error: msg.slice(0, 300), permanent: r.status >= 400 && r.status < 500 && r.status !== 429 && r.status !== 401 };
    } catch (e) { return { ok: false, error: `Could not reach WhatsApp (${e.name}).`, permanent: false }; }
  }
  /** Webhook JSON → [{ id, phone, name, text }], for our number only. */
  function parse(payload) {
    const out = [];
    for (const entry of payload.entry || []) for (const { value: v } of entry.changes || []) {
      if (!v || !v.messages || (v.metadata || {}).phone_number_id !== cfg.phoneNumberId) continue;
      for (const m of v.messages) {
        if (!m.id || !/^\d{8,15}$/.test(m.from || '')) continue;
        const text = m.text?.body || m.button?.text || m.interactive?.button_reply?.title || m.interactive?.list_reply?.title
          || m[m.type]?.caption || (m.type === 'reaction' ? '' : `[${m.type || 'message'}]`);
        if (!text) continue;
        const who = (v.contacts || []).find(c => c.wa_id === m.from);
        out.push({ id: m.id, phone: '+' + m.from, name: (who && who.profile && who.profile.name || '').slice(0, 80), text: text.slice(0, 4000) });
      }
    }
    return out;
  }
  return {
    ready, send, parse, isLive: id => ready && cfg.workspaceId === id,
    verifySignature: (raw, header) => ready && safeEqual(header, 'sha256=' + createHmac('sha256', cfg.appSecret).update(raw).digest('hex')),
    verifyToken: t => ready && safeEqual(t, cfg.verifyToken),
  };
}
