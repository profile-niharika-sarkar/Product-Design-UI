/* seed/demo · sample people + scripted history (only for a fresh demo) */

import W from '../core/when.js';

const DEMO = Object.freeze({
  config: { workspaceName: 'Diya & Wick Co.' },
  team: [
    { id: 'u_owner', name: 'Asha Menon', role: 'owner' },
    { id: 'u_rahul', name: 'Rahul Verma', role: 'member' },
  ],
  customers: [
    { name: 'Meera Pillai', phone: '+919930044556' },
    { name: 'Sana Qureshi', phone: '+919811022334' },
    { name: 'Arjun Das', phone: '+919740055667' },
    { name: 'Kavya Iyer', phone: '+919820011223' },
    { name: 'Priya Nair', phone: '+919900012345' },
  ],
  // d = days before today, t = local time; or ago = minutes before now.
  script: [
    { d: 6, t: '09:40', as: 'u_owner', say: 'add Kavya Iyer 98200 11223 45k corporate diwali gifting, about 200 boxes' },
    { d: 6, t: '10:15', as: 'cust:+919930044556', name: 'Meera Pillai', say: 'Hi! Do you make custom scented candles for weddings? Need around 150 favours.' },
    { d: 6, t: '11:00', as: 'u_owner', say: 'move Meera contacted' },
    { d: 6, t: '12:30', as: 'u_rahul', say: 'add Rohan Kapoor 98110 55443 18k restaurant table candles, monthly order' },
    { d: 6, t: '16:00', as: 'u_owner', say: 'add Dev Malhotra 97690 12345 60k hotel lobby reed diffusers' },
    { d: 5, t: '10:10', as: 'u_owner', say: 'note Kavya wants brass diyas + soy candles with a logo sleeve' },
    { d: 5, t: '10:12', as: 'u_owner', say: 'move Kavya quoted' },
    { d: 5, t: '15:30', as: 'u_rahul', say: 'add Nisha Rao 99870 66778 12k housewarming return gifts' },
    { d: 5, t: '18:00', as: 'cust:+919811022334', name: 'Sana Qureshi', say: 'Hello, saw your Instagram. Do you deliver to Pune?' },
    { d: 4, t: '09:30', as: 'u_owner', say: 'move Dev negotiating' },
    { d: 4, t: '11:00', as: 'u_rahul', say: 'add Imran Sheikh 98330 77889 25k gym reception diffusers' },
    { d: 4, t: '14:00', as: 'u_owner', say: 'lost Dev price' },
    { d: 3, t: '10:00', as: 'u_rahul', say: 'move Rohan quoted' },
    { d: 3, t: '12:00', as: 'u_owner', say: 'add Tara Bose 98450 33221 8k birthday hamper' },
    { d: 3, t: '12:05', as: 'u_owner', say: 'note Tara wants lavender, gift wrap in kraft paper' },
    { d: 3, t: '17:30', as: 'cust:+919740055667', name: 'Arjun Das', say: 'Hi, need 40 jar candles for an office event on the 20th. Price?' },
    { d: 2, t: '10:00', as: 'u_owner', say: 'move Sana contacted' },
    { d: 2, t: '10:30', as: 'u_owner', say: 'remind Kavya tomorrow 11am send sample box photos' },
    { d: 2, t: '13:00', as: 'u_rahul', say: 'won Rohan 18k' },
    { d: 2, t: '16:00', as: 'u_owner', say: 'add Vikram Joshi 98190 44556 90k wedding planner, recurring orders' },
    { d: 1, t: '09:30', as: 'u_owner', say: 'move Arjun quoted' },
    { d: 1, t: '09:35', as: 'u_owner', say: 'remind Arjun tomorrow 4pm call about delivery date' },
    { d: 1, t: '11:00', as: 'u_rahul', say: 'remind Nisha in 3 days check if she liked the samples' },
    { d: 1, t: '15:00', as: 'u_owner', say: 'won Tara 8k' },
    { d: 1, t: '17:00', as: 'u_owner', say: 'move Vikram negotiating' },
    { d: 1, t: '17:05', as: 'u_owner', say: 'remind Vikram next week share bulk pricing' },
    { ago: 150, as: 'cust:+919930044556', name: 'Meera Pillai', say: 'Can you share the catalogue again? My cousin wants to see it too.' },
    { ago: 120, as: 'u_owner', say: 'remind Meera in 3 hours share wedding catalogue' },
    { ago: 60, as: 'u_rahul', say: 'remind Imran in 5 hours send diffuser price list' },
    { ago: 30, as: 'u_owner', say: 'note Sana prefers delivery before Saturday' },
  ],
});
/** Replays the script through the real bot + scheduler with a pinned clock. */
function seedDemo({ clock, deliver, tick, now = Date.now() }) {
  const at = s => s.ago != null ? now - s.ago * W.MIN : (() => { const [h, m] = s.t.split(':').map(Number); return W.atTime(W.addDays(now, -s.d), h, m); })();
  const steps = DEMO.script.map(s => ({ ...s, at: at(s) })).filter(s => s.at <= now).sort((a, b) => a.at - b.at);
  const failures = [];
  for (const s of steps) {
    clock.pin(s.at);
    tick();
    const replies = deliver(s.as, s.say, { name: s.name });
    if (replies && replies.some(r => r.error)) failures.push(s.say);
  }
  clock.unpin();
  tick();
  return { steps: steps.length, failures };
}
export default { DEMO, seedDemo };
