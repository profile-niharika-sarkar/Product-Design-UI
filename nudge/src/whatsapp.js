// Thin WhatsApp Cloud API client. With no credentials it runs in "dry" mode: messages are only logged to the outbox.
const crypto = require('node:crypto');

function createWhatsApp({ store, now = () => Date.now(), env = process.env }) {
  const token = env.WA_TOKEN;
  const phoneId = env.WA_PHONE_ID;
  const template = env.WA_TEMPLATE; // optional approved template with one body variable {{1}}
  const templateLang = env.WA_TEMPLATE_LANG || 'en';
  const live = Boolean(token && phoneId);
  const base = `https://graph.facebook.com/${env.WA_API_VERSION || 'v21.0'}/${phoneId}/messages`;

  async function post(body) {
    const res = await fetch(base, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ messaging_product: 'whatsapp', ...body }),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, data };
  }

  // Free-form text only works inside the 24h customer-service window. Outside it, WhatsApp rejects the
  // message (error 131047) and we retry with an approved template so reminders still arrive.
  async function send(to, text) {
    if (!live) {
      store.logOut(to, text, now(), 'dry');
      return { ok: true, dry: true };
    }
    try {
      let r = await post({ to, type: 'text', text: { body: text, preview_url: true } });
      if (!r.ok && template && [131047, 131051, 131026].includes(r.data?.error?.code)) {
        r = await post({
          to, type: 'template',
          template: {
            name: template, language: { code: templateLang },
            components: [{ type: 'body', parameters: [{ type: 'text', text: text.replace(/\n+/g, ' · ').slice(0, 900) }] }],
          },
        });
      }
      store.logOut(to, text, now(), r.ok ? 'sent' : 'error:' + (r.data?.error?.message || 'unknown'));
      return r;
    } catch (e) {
      store.logOut(to, text, now(), 'error:' + e.message);
      return { ok: false, error: e.message };
    }
  }

  function verifySignature(rawBody, header) {
    const secret = env.WA_APP_SECRET;
    if (!secret) return true; // not configured → skip (fine for local dev)
    if (!header || !header.startsWith('sha256=')) return false;
    const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
    const got = header.slice(7);
    return got.length === expected.length && crypto.timingSafeEqual(Buffer.from(got), Buffer.from(expected));
  }

  // Extract {from, text, name, id} from Meta's webhook payload.
  function parseWebhook(payload) {
    const out = [];
    for (const entry of payload?.entry || []) {
      for (const ch of entry.changes || []) {
        const v = ch.value || {};
        const names = Object.fromEntries((v.contacts || []).map((c) => [c.wa_id, c.profile?.name]));
        for (const m of v.messages || []) {
          let text = '';
          if (m.type === 'text') text = m.text?.body || '';
          else if (m.type === 'button') text = m.button?.text || '';
          else if (m.type === 'interactive') text = m.interactive?.button_reply?.title || m.interactive?.list_reply?.title || '';
          else text = `[${m.type} received]`;
          out.push({ id: m.id, from: m.from, text, name: names[m.from] });
        }
      }
    }
    return out;
  }

  return { send, live, verifySignature, parseWebhook };
}

module.exports = { createWhatsApp };
