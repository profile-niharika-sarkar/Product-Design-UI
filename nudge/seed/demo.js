// Demo seed data, kept apart from application code. The script is replayed through the real bot and scheduler, so the
// resulting history, reminders and nudges are exactly what the product would have produced. Used by `npm run demo`
// (server) and by the in-browser demo. Never loaded in production unless someone runs `cli.js seed-demo`.
import { localDayRange } from '../src/core/when.js';

export const DEMO_TEAM = [
  { phone: '919800000001', name: 'Asha', role: 'owner' },
  { phone: '919800000002', name: 'Ravi', role: 'member' },
];
export const DEMO_PASSWORD = 'demo1234';
export const DEMO_CUSTOMERS = { '919845012345': 'Kavya Iyer', '919833344455': 'Meera Joshi', '919812300456': 'Tara Singh' };
export const DEMO_CONFIG = { business: { name: 'Lumen Crafts' }, joinCode: 'team' };

const [ASHA, RAVI] = DEMO_TEAM.map((t) => t.phone);
// [day relative to today, local time, sender, message]
export const DEMO_SCRIPT = [
  [-6, '10:05', ASHA, 'add Priya Shah 98765 43210 wants 50 scented candles for Diwali gifting'],
  [-6, '10:06', ASHA, 'remind Priya tomorrow 11am send catalogue'],
  [-6, '12:30', RAVI, 'add Rohan Mehta 99887 76655 cafe owner, 200 diyas for the opening'],
  [-6, '15:10', '919845012345', 'Hello! Saw your stall at the craft fair. Do you take custom orders?'],
  [-6, '15:20', ASHA, 'Kavya wants 3 hampers with brass diyas'],
  [-6, '15:21', ASHA, 'move Kavya talking'],
  [-5, '11:02', ASHA, 'done Priya sent catalogue on WhatsApp'],
  [-5, '11:05', ASHA, 'move Priya talking'],
  [-5, '13:00', ASHA, 'add Sneha Kapoor 90040 11223 wedding return gifts, 120 pieces'],
  [-5, '13:02', ASHA, 'move Sneha quoted'],
  [-5, '13:03', ASHA, 'note Sneha quoted ₹180 per piece, waiting on her mother'],
  [-4, '10:30', RAVI, 'add Dev Malhotra 98200 55443 corporate gifting for 40 staff'],
  [-4, '10:31', RAVI, 'move Dev talking'],
  [-4, '16:00', ASHA, 'won Kavya 18500'],
  [-3, '12:00', RAVI, 'add Arjun Rao 97300 22110 wanted 500 candles at ₹40'],
  [-3, '12:02', RAVI, 'lost Arjun Price, went with a wholesaler'],
  [-3, '17:45', ASHA, 'add Fatima - walk-in, asked about bulk diyas'],
  [-2, '11:20', '919833344455', 'Hi, do you do gift hampers for 30 people? Need them by the 20th'],
  [-2, '11:25', ASHA, 'remind Meera tomorrow 11am send hamper options and prices'],
  [-2, '18:00', RAVI, 'add Nikhil Bose 98111 22233 office Diwali order, 300 candles'],
  [-2, '18:05', RAVI, 'move Nikhil quoted'],
  [-1, '10:00', RAVI, 'won Nikhil 42k'],
  [-1, '11:00', null, null], // just let the scheduler run (Meera's reminder fires)
  [-1, '14:00', ASHA, 'move Priya quoted'],
  [-1, '14:01', ASHA, 'Priya liked the lavender set, quote sent for 50 pcs'],
  [-1, '14:02', ASHA, 'remind Priya tomorrow 5pm check if she approved the quote'],
  [-1, '16:30', RAVI, 'Rohan wants samples before deciding'],
  [-1, '16:31', RAVI, 'remind Rohan in 2 days drop samples at the cafe'],
];

/**
 * Replays DEMO_SCRIPT into an empty store.
 * clock.set(t) moves the shared clock; clock.reset() returns it to real time.
 * hooks.message(from, text, result) lets the caller record chat threads (the browser demo does).
 * Delivery goes through the scheduler's / caller's normal `send`.
 */
export async function seedDemo({ store, bot, scheduler, clock, offsetMin, send, hooks = {} }) {
  if (store.allContacts().length) throw new Error('Refusing to seed: the database already has leads.');
  const start = clock.now();
  const [midnight] = localDayRange(start, offsetMin);
  const at = (d, hm) => { const [h, m] = hm.split(':').map(Number); return midnight + d * 864e5 + (h * 60 + m) * 6e4; };
  clock.set(at(-7, '09:00'));
  for (const t of DEMO_TEAM) if (!store.teamMember(t.phone)) store.addTeam(t.phone, t.name, clock.now(), t.role);
  try {
    for (const [d, hm, from, text] of DEMO_SCRIPT) {
      clock.set(at(d, hm));
      await scheduler.tick({ digest: false });
      if (!text) continue;
      const r = bot.handle(from, text, DEMO_CUSTOMERS[from]);
      hooks.message?.(from, text, r);
      for (const reply of r.replies) await send(from, reply, 'reply');
      for (const n of r.notify) await send(n.to, n.text, 'alert');
    }
  } finally { clock.reset(); }
}
