/** The public enquiry form: its choices and its validation. The page and the server both use this. */
import F from '../core/format.js';

/** SAMPLE offerings. Replace with your real services before taking real enquiries, and set SAMPLE to false. */
export const SAMPLE = true;
export const SERVICES = [
  { id: 'website', name: 'Website design', about: 'A clear, mobile-ready site that turns visitors into enquiries.' },
  { id: 'automation', name: 'Sales automation', about: 'Follow-ups and reminders that run without spreadsheets.' },
  { id: 'consultation', name: 'Consultation', about: 'A working session to map your sales process.' },
];
export const BUDGETS = ['Under ₹25,000', '₹25,000 – ₹75,000', '₹75,000 – ₹2,00,000', 'Above ₹2,00,000', 'Not sure yet'];
export const STARTS = ['As soon as possible', 'Within a month', 'In 1–3 months', 'Just exploring'];
export const CHANNELS = ['WhatsApp', 'Email', 'Phone call'];
export const SOURCES = ['Website', 'Instagram', 'LinkedIn', 'Referral'];
export const CONSENT_VERSION = '2026-12-24';

const clean = (v, max) => String(v ?? '').replace(/\0/g, '').trim().replace(/[ \t]+/g, ' ').slice(0, max);
const oneLine = (v, max) => clean(v, max).replace(/\s+/g, ' ');

/** → { ok, errors: { field: message }, value } */
export function validateEnquiry(input = {}, cc = '91') {
  const errors = {};
  const v = {
    name: oneLine(input.name, 80), email: oneLine(input.email, 120).toLowerCase(), business: oneLine(input.business, 80),
    requirements: clean(input.requirements, 500), service: String(input.service || ''), budget: String(input.budget || ''),
    start: String(input.start || ''), channel: String(input.channel || ''),
    source: SOURCES.find(s => s.toLowerCase() === String(input.source || '').toLowerCase()) || 'Website',
  };
  const typed = String(input.phone || '').trim();
  v.phone = /^\+?[\d\s().-]{7,24}$/.test(typed) ? F.normPhone(typed, cc) : null;
  if (v.name.length < 2) errors.name = 'Enter your full name.';
  if (!v.phone) errors.phone = 'Enter a WhatsApp number with country code, for example +91 98765 43210.';
  if (!/^[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}$/.test(v.email)) errors.email = 'Enter a valid email address.';
  if (!SERVICES.some(s => s.id === v.service)) errors.service = 'Choose a service.';
  if (!BUDGETS.includes(v.budget)) errors.budget = 'Choose a budget range.';
  if (v.requirements.length < 10) errors.requirements = 'Tell us a little more (at least 10 characters).';
  if (!STARTS.includes(v.start)) errors.start = 'Choose when you want to start.';
  if (!CHANNELS.includes(v.channel)) errors.channel = 'Choose how we should reach you.';
  if (input.consent !== true) errors.consent = 'We need your permission to contact you.';
  if (input.privacy !== true) errors.privacy = 'Please acknowledge the privacy policy.';
  return { ok: !Object.keys(errors).length, errors, value: v };
}
export const serviceName = id => (SERVICES.find(s => s.id === id) || {}).name || id;
export const newReference = () => 'NDG-' + crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase();
