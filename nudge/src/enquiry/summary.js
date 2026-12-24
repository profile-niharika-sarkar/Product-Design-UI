/** The text the team reads on the lead's timeline and in the alert. */
import { serviceName } from './schema.js';

export const summarise = (v, reference) => [
  `Enquiry ${reference}: ${serviceName(v.service)}`, `Budget: ${v.budget} · Start: ${v.start}`, `Reply by ${v.channel} · ${v.email}`,
  v.business && `Business: ${v.business}`, `Needs: ${v.requirements}`,
].filter(Boolean).join('\n');

export const enquiryData = (v, reference) => ({ reference, name: v.name, phone: v.phone, source: v.source, summary: summarise(v, reference), details: { ...v, reference } });
