/** Settings from environment variables. Accepts both the current Supabase key names and the older ones. */
export function readEnv(e = process.env) {
  const first = (...names) => names.map(n => (e[n] || '').trim()).find(Boolean) || '';
  const env = {
    supabaseUrl: first('SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL'),
    publishableKey: first('SUPABASE_PUBLISHABLE_KEY', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_ANON_KEY', 'NEXT_PUBLIC_SUPABASE_ANON_KEY'),
    secretKey: first('SUPABASE_SECRET_KEY', 'SUPABASE_SERVICE_ROLE_KEY'),
    siteUrl: first('SITE_URL').replace(/\/+$/, ''),
    cronSecret: first('CRON_SECRET'),
    enquiry: {
      workspaceId: first('ENQUIRY_WORKSPACE_ID', 'WHATSAPP_WORKSPACE_ID'),
      whatsappNumber: first('ENQUIRY_WHATSAPP_NUMBER').replace(/\D/g, ''),
    },
    whatsapp: {
      token: first('WHATSAPP_TOKEN'), phoneNumberId: first('WHATSAPP_PHONE_NUMBER_ID'), appSecret: first('WHATSAPP_APP_SECRET'),
      verifyToken: first('WHATSAPP_VERIFY_TOKEN'), workspaceId: first('WHATSAPP_WORKSPACE_ID'),
      template: first('WHATSAPP_TEMPLATE'), templateLang: first('WHATSAPP_TEMPLATE_LANG') || 'en',
      graphUrl: first('WHATSAPP_GRAPH_URL') || 'https://graph.facebook.com/v23.0',
    },
  };
  env.missing = [['SUPABASE_URL', env.supabaseUrl], ['SUPABASE_PUBLISHABLE_KEY', env.publishableKey], ['SUPABASE_SECRET_KEY', env.secretKey]].filter(([, v]) => !v).map(([k]) => k);
  return env;
}
