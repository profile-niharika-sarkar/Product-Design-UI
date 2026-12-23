-- Runs Nudge's schedule every minute: due follow-ups, morning digests, unsent WhatsApp messages.
-- Paste into Supabase → SQL Editor after your first deploy, with the two values replaced. Safe to run again.
create extension if not exists pg_cron;
create extension if not exists pg_net;

delete from vault.secrets where name in ('nudge_cron_url', 'nudge_cron_secret');
select vault.create_secret('https://YOUR-APP.vercel.app/api/cron', 'nudge_cron_url');
select vault.create_secret('YOUR_CRON_SECRET', 'nudge_cron_secret');

select cron.schedule('nudge-every-minute', '* * * * *', $$
  select net.http_get(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'nudge_cron_url'),
    headers := jsonb_build_object('Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'nudge_cron_secret')),
    timeout_milliseconds := 55000);
$$);

-- Check it: select status_code, content, created from net._http_response order by created desc limit 5;
-- Stop it:  select cron.unschedule('nudge-every-minute');
