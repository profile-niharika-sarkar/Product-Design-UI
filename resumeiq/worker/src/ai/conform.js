/**
 * Fits model output to one of our schemas. Workers AI does not guarantee that a
 * reply follows the schema, so wrong types are converted or emptied and unknown
 * keys dropped. Returns undefined when a value cannot be used at all.
 */
export function conform(value, schema) {
  switch (schema.type) {
    case 'object': {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
      return Object.fromEntries(Object.entries(schema.properties).map(([k, s]) => [k, conform(value[k], s) ?? empty(s)]));
    }
    case 'array': {
      const list = Array.isArray(value) ? value : value === undefined || value === null || value === '' ? [] : [value];
      return list.map((v) => conform(v, schema.items)).filter((v) => v !== undefined && v !== '');
    }
    case 'string': {
      const s = typeof value === 'string' ? value : typeof value === 'number' ? String(value) : undefined;
      // Open models sometimes write these where a value is absent.
      if (s === undefined || /^\s*(null|none|n\/a|undefined)\s*$/i.test(s)) return undefined;
      return schema.enum && !schema.enum.includes(s) ? schema.enum[0] : s;
    }
    case 'boolean': return typeof value === 'boolean' ? value : { true: true, false: false }[String(value).toLowerCase()];
    case 'number': { const n = typeof value === 'string' ? parseFloat(value) : value; return Number.isFinite(n) ? n : undefined; }
    default: return undefined;
  }
}
// A missing boolean stays undefined: callers treat only an explicit false as "leave out".
const empty = (s) => ({ object: () => conform({}, s), array: () => [], string: () => s.enum?.[0] ?? '', number: () => 0 }[s.type]?.());

/** True if the reply is an object holding at least one expected key. */
export const looksRight = (value, schema) =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value) && Object.keys(schema.properties).some((k) => k in value);
