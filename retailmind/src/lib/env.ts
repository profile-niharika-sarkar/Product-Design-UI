/**
 * The standalone HTML build (npm run build:html) runs from file://, where path
 * URLs can't be served, so it routes with the URL hash instead.
 */
export const HASH_ROUTER = import.meta.env.VITE_ROUTER === 'hash';
