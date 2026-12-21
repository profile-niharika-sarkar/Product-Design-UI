import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const API_URL = import.meta.env.VITE_API_URL?.replace(/\/$/, '');
export const isConfigured = Boolean(url && key && API_URL);

// Used for sign-in only. All data goes through the API.
export const supabase = isConfigured ? createClient(url, key) : null;
