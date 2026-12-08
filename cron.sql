-- Bookou · roda a função de lembretes a cada 15 minutos.
-- Troque COLE_O_CRON_SECRET pelo mesmo valor do secret CRON_SECRET da função.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'bookou-lembretes',
  '*/15 * * * *',
  $$
  select net.http_post(
    url := 'https://shksqmampkyzuppaavos.supabase.co/functions/v1/lembretes',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', 'COLE_O_CRON_SECRET'),
    body := '{}'::jsonb
  );
  $$
);
