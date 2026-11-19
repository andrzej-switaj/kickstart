-- =====================================================================
-- KickStart – powiadomienia push (uruchom PO wdrożeniu funkcji "notify")
-- Przed uruchomieniem podmień 3 wartości oznaczone <<< >>>.
-- =====================================================================

create extension if not exists pg_net;
create extension if not exists pg_cron;

insert into public.private_settings (key, value) values
  ('notify_url',  'https://<<<PROJECT_REF>>>.supabase.co/functions/v1/notify'),
  ('anon_key',    '<<<ANON_KEY>>>'),
  ('cron_secret', '<<<CRON_SECRET>>>')
on conflict (key) do update set value = excluded.value;

-- Wywołanie funkcji notify z bazy
create or replace function public._call_notify(p_body jsonb)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare
  v_url text := (select value from public.private_settings where key = 'notify_url');
  v_anon text := (select value from public.private_settings where key = 'anon_key');
  v_secret text := (select value from public.private_settings where key = 'cron_secret');
begin
  if v_url is null then return; end if;
  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || v_anon,
      'x-cron-secret', v_secret
    ),
    body := p_body
  );
end;
$$;
revoke all on function public._call_notify(jsonb) from public, anon, authenticated;

-- Powiadom rodzica/syna o nowym zdarzeniu (trening ukończony, prośba o nagrodę, decyzja)
create or replace function public._on_event_insert()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
begin
  if new.type in ('session_done', 'redeem_request', 'redeem_resolve', 'points_adjust', 'bedtime') then
    perform public._call_notify(jsonb_build_object(
      'kind', 'event', 'family_id', new.family_id, 'id', new.id, 'type', new.type, 'payload', new.payload
    ));
  end if;
  return new;
end;
$$;

drop trigger if exists events_notify on public.events;
create trigger events_notify after insert on public.events
for each row execute function public._on_event_insert();

-- Przypomnienia: co 5 minut funkcja sprawdza godziny z ustawień rodzica
select cron.unschedule('kickstart-reminders') where exists (select 1 from cron.job where jobname = 'kickstart-reminders');
select cron.schedule('kickstart-reminders', '*/5 * * * *', $$ select public._call_notify('{"kind":"reminders"}'::jsonb); $$);
