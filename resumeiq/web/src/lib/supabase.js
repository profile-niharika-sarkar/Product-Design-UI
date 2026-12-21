import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const API_URL = import.meta.env.VITE_API_URL?.replace(/\/$/, '');
// A URL pasted into the key field builds fine, then fails every sign-in with "Invalid API key".
const keyIsUrl = /^https?:/i.test(key ?? '');
if (keyIsUrl) console.error('VITE_SUPABASE_PUBLISHABLE_KEY holds a URL. Set it to the publishable key and redeploy.');
export const isConfigured = Boolean(url && key && API_URL) && !keyIsUrl;

// Used for sign-in only. All data goes through the API.
export const supabase = isConfigured ? createClient(url, key) : null;
