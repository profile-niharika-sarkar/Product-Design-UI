/** The public enquiry page. Live: posts to the API. Not switched on: writes to the browser demo and says so. */
import '../fonts.js';
import '../styles/crm.css';
import '../styles/public.css';
import { SAMPLE, SERVICES, BUDGETS, STARTS, CHANNELS, validateEnquiry, serviceName, newReference } from './schema.js';
import { enquiryData } from './summary.js';

const $ = id => document.getElementById(id);
const form = $('form'), send = $('send'), formError = $('formError');
const option = (value, label = value) => Object.assign(document.createElement('option'), { value, textContent: label });
for (const [name, list] of [['service', SERVICES.map(s => [s.id, s.name])], ['budget', BUDGETS.map(b => [b])], ['start', STARTS.map(s => [s])], ['channel', CHANNELS.map(c => [c])]])
  form.elements[name].append(option('', 'Choose…'), ...list.map(x => option(...x)));
$('sample').hidden = !SAMPLE;
for (const s of SERVICES) {
  const li = document.createElement('li');
  li.innerHTML = '<h3></h3><p></p><p>Pricing on enquiry</p><button type="button" class="btn">Enquire</button>';
  li.querySelector('h3').textContent = s.name; li.querySelector('p').textContent = s.about;
  const b = li.querySelector('button'); b.setAttribute('aria-label', `Enquire about ${s.name}`);
  b.onclick = () => { form.hidden = false; $('done').hidden = true; form.elements.service.value = s.id; form.elements.name.focus(); };
  $('services').append(li);
}

let mode = null, number = null;   // 'live' | 'demo'; null while unknown
const waLink = text => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
async function connect() {
  try {
    const r = await fetch('/api/enquiry', { headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error(r.status);
    const info = await r.json();
    mode = info.live ? 'live' : 'demo'; number = info.whatsapp;
  } catch { return false; }
  $('demo').hidden = $('fill').hidden = mode !== 'demo';
  if (number) { $('chat').href = waLink('Hi! I have a question about your services.'); $('chat').hidden = false; }
  return true;
}
connect();

function showErrors(errors) {
  form.querySelectorAll('label .err').forEach(e => e.remove());
  form.querySelectorAll('[aria-invalid]').forEach(e => { e.removeAttribute('aria-invalid'); e.removeAttribute('aria-describedby'); });
  for (const [name, message] of Object.entries(errors)) {
    const input = form.elements[name], id = `err-${name}`;
    if (!input) continue;
    input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', id);
    input.closest('label').append(Object.assign(document.createElement('span'), { className: 'err', id, textContent: message }));
  }
  form.querySelector('[aria-invalid]')?.focus();
}
const fail = message => { formError.textContent = message; formError.hidden = false; };

const read = () => ({ ...Object.fromEntries(new FormData(form)), consent: form.elements.consent.checked, privacy: form.elements.privacy.checked, source: new URLSearchParams(location.search).get('source') });

async function post(body) {
  const r = await fetch('/api/enquiry', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-requested-with': 'nudge' }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => null);
  if (!r.ok || !data?.ok) throw Object.assign(new Error(data?.error?.message || 'We could not send that. Please try again.'), { fields: data?.error?.details?.fields || data?.error?.fields });
  return data.reference;
}
async function demo(value) {
  const { default: Local } = await import('../ui/adapters/local.js');
  const api = Local.createLocalAdapter(), reference = newReference();
  await api.init();
  await api.call('enquiry', enquiryData(value, reference));
  return reference;
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  formError.hidden = true;
  const body = read(), checked = validateEnquiry(body);
  showErrors(checked.errors);
  if (!checked.ok) return;
  send.disabled = true; send.textContent = 'Sending…';
  try {
    if (!mode && !(await connect())) throw new Error('We could not reach the server. Check your connection and try again.');
    const reference = mode === 'live' ? await post(body) : await demo(checked.value);
    form.hidden = true; $('done').hidden = false;
    $('doneTitle').textContent = mode === 'live' ? 'Enquiry received' : 'Demo enquiry saved';
    $('doneText').textContent = mode === 'live' ? `Thank you. Your reference is ${reference}.` : `Reference ${reference}. Nothing was sent: it is on the sample board in this browser.`;
    $('seeBoard').hidden = mode !== 'demo';
    if (number && mode === 'live') { $('handoff').href = waLink(`Hi! I sent enquiry ${reference} about ${serviceName(checked.value.service)}. My name is ${checked.value.name}.`); $('handoff').hidden = false; }
    form.reset(); $('done').focus();
  } catch (e) {
    if (e.fields) showErrors(e.fields);
    fail(e.message);
  } finally { send.disabled = false; send.textContent = 'Send enquiry'; }
});

$('fill').onclick = () => {
  const sample = { name: 'Test Visitor', phone: '+91 90000 00001', email: 'test.visitor@example.com', business: 'Sample Traders', service: SERVICES[0].id, budget: BUDGETS[1], start: STARTS[1], channel: CHANNELS[0], requirements: 'Made-up enquiry to try the form from start to finish.' };
  for (const [k, v] of Object.entries(sample)) form.elements[k].value = v;
};
