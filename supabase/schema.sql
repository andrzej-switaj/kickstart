-- =====================================================================
-- KickStart – schemat bazy Supabase
-- Wklej całość w: Supabase → SQL Editor → New query → Run
-- Można uruchomić wielokrotnie (bezpieczne).
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- tabele ----------
create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  pin_hash text not null,
  pin_fails int not null default 0,
  pin_locked_until timestamptz,
  config jsonb not null,
  config_updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.events (
  seq bigserial primary key,
  family_id uuid not null references public.families(id) on delete cascade,
  id uuid not null,
  type text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null,
  received_at timestamptz not null default now(),
  unique (family_id, id)
);
create index if not exists events_family_seq on public.events (family_id, seq);

create table if not exists public.push_subs (
  id bigserial primary key,
  family_id uuid not null references public.families(id) on delete cascade,
  role text not null check (role in ('child', 'parent')),
  endpoint text unique not null,
  sub jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.reminder_log (
  family_id uuid not null references public.families(id) on delete cascade,
  slot text not null,
  day date not null,
  primary key (family_id, slot, day)
);

-- Ustawienia prywatne (adres funkcji, sekret) – tylko dla bazy
create table if not exists public.private_settings (
  key text primary key,
  value text not null
);

-- RLS włączone, brak polityk = brak bezpośredniego dostępu przez API.
-- Aplikacja korzysta wyłącznie z funkcji poniżej.
alter table public.families enable row level security;
alter table public.events enable row level security;
alter table public.push_subs enable row level security;
alter table public.reminder_log enable row level security;
alter table public.private_settings enable row level security;

-- ---------- pomocnicze ----------
create or replace function public._family(p_code text)
returns public.families language sql stable security definer set search_path = public, extensions as $$
  select * from public.families where code = upper(trim(p_code)) limit 1;
$$;

-- Sprawdza PIN z blokadą po 5 błędnych próbach (15 min)
create or replace function public._verify_pin(p_family public.families, p_pin text)
returns text language plpgsql security definer set search_path = public, extensions as $$
begin
  if p_family.id is null then return 'not_found'; end if;
  if p_family.pin_locked_until is not null and p_family.pin_locked_until > now() then return 'locked'; end if;
  if p_pin is not null and p_family.pin_hash = crypt(p_pin, p_family.pin_hash) then
    update public.families set pin_fails = 0, pin_locked_until = null where id = p_family.id;
    return 'ok';
  end if;
  update public.families
     set pin_fails = pin_fails + 1,
         pin_locked_until = case when pin_fails + 1 >= 5 then now() + interval '15 minutes' else null end
   where id = p_family.id;
  return 'pin';
end;
$$;

-- ---------- API ----------
create or replace function public.create_family(p_pin text, p_config jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  v_code text;
  v_alpha text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_row public.families;
  i int;
begin
  if p_pin !~ '^\d{4,8}$' then return jsonb_build_object('ok', false, 'error', 'pin_format'); end if;
  if pg_column_size(p_config) > 200000 then return jsonb_build_object('ok', false, 'error', 'too_big'); end if;
  loop
    v_code := '';
    for i in 1..8 loop
      v_code := v_code || substr(v_alpha, 1 + floor(random() * length(v_alpha))::int, 1);
    end loop;
    exit when not exists (select 1 from public.families where code = v_code);
  end loop;
  insert into public.families (code, pin_hash, config)
  values (v_code, crypt(p_pin, gen_salt('bf')), p_config)
  returning * into v_row;
  return jsonb_build_object('ok', true, 'code', v_row.code, 'updated_at', v_row.config_updated_at);
end;
$$;

create or replace function public.get_family(p_code text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare v public.families;
begin
  v := public._family(p_code);
  if v.id is null then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  return jsonb_build_object('ok', true, 'config', v.config, 'updated_at', v.config_updated_at);
end;
$$;

create or replace function public.check_pin(p_code text, p_pin text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare r text;
begin
  r := public._verify_pin(public._family(p_code), p_pin);
  return jsonb_build_object('ok', r = 'ok', 'error', case when r = 'ok' then null else r end);
end;
$$;

create or replace function public.save_config(p_code text, p_pin text, p_config jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare v public.families; r text; t timestamptz := now();
begin
  v := public._family(p_code);
  r := public._verify_pin(v, p_pin);
  if r <> 'ok' then return jsonb_build_object('ok', false, 'error', r); end if;
  if pg_column_size(p_config) > 200000 then return jsonb_build_object('ok', false, 'error', 'too_big'); end if;
  update public.families set config = p_config, config_updated_at = t where id = v.id;
  return jsonb_build_object('ok', true, 'updated_at', t);
end;
$$;

create or replace function public.change_pin(p_code text, p_old text, p_new text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare v public.families; r text;
begin
  if p_new !~ '^\d{4,8}$' then return jsonb_build_object('ok', false, 'error', 'pin_format'); end if;
  v := public._family(p_code);
  r := public._verify_pin(v, p_old);
  if r <> 'ok' then return jsonb_build_object('ok', false, 'error', r); end if;
  update public.families set pin_hash = crypt(p_new, gen_salt('bf')) where id = v.id;
  return jsonb_build_object('ok', true);
end;
$$;

-- Zdarzenia: syn dodaje treningi/quizy/prośby; rodzic (z PIN-em) – decyzje i bonusy
create or replace function public.push_events(p_code text, p_pin text, p_events jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  v public.families;
  e jsonb;
  parent_ok boolean := null;
  n int := 0;
  skipped int := 0;
begin
  v := public._family(p_code);
  if v.id is null then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if jsonb_typeof(p_events) <> 'array' or jsonb_array_length(p_events) > 200 then
    return jsonb_build_object('ok', false, 'error', 'bad_input');
  end if;
  for e in select * from jsonb_array_elements(p_events) loop
    if coalesce(e->>'type', '') not in ('session_done', 'quiz_done', 'redeem_request', 'redeem_resolve', 'points_adjust', 'bedtime')
       or pg_column_size(e) > 20000 then
      skipped := skipped + 1; continue;
    end if;
    if e->>'type' in ('redeem_resolve', 'points_adjust') then
      if parent_ok is null then parent_ok := (public._verify_pin(v, p_pin) = 'ok'); end if;
      if not parent_ok then skipped := skipped + 1; continue; end if;
    end if;
    insert into public.events (family_id, id, type, payload, created_at)
    values (v.id, (e->>'id')::uuid, e->>'type', coalesce(e->'payload', '{}'::jsonb),
            least(coalesce((e->>'created_at')::timestamptz, now()), now() + interval '1 hour'))
    on conflict (family_id, id) do nothing;
    n := n + 1;
  end loop;
  return jsonb_build_object('ok', true, 'inserted', n, 'skipped', skipped);
end;
$$;

create or replace function public.pull_events(p_code text, p_since bigint)
returns table (seq bigint, id uuid, type text, payload jsonb, created_at timestamptz)
language sql stable security definer set search_path = public, extensions as $$
  select e.seq, e.id, e.type, e.payload, e.created_at
    from public.events e
    join public.families f on f.id = e.family_id
   where f.code = upper(trim(p_code)) and e.seq > coalesce(p_since, 0)
   order by e.seq
   limit 500;
$$;

create or replace function public.save_push_sub(p_code text, p_role text, p_sub jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare v public.families;
begin
  v := public._family(p_code);
  if v.id is null then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if p_role not in ('child', 'parent') or p_sub->>'endpoint' is null then
    return jsonb_build_object('ok', false, 'error', 'bad_input');
  end if;
  insert into public.push_subs (family_id, role, endpoint, sub)
  values (v.id, p_role, p_sub->>'endpoint', p_sub)
  on conflict (endpoint) do update set family_id = excluded.family_id, role = excluded.role, sub = excluded.sub;
  return jsonb_build_object('ok', true);
end;
$$;

-- Uprawnienia: tylko funkcje API dla aplikacji, funkcje pomocnicze ukryte
revoke all on function public._family(text) from public, anon, authenticated;
revoke all on function public._verify_pin(public.families, text) from public, anon, authenticated;
grant execute on function public.create_family(text, jsonb) to anon;
grant execute on function public.get_family(text) to anon;
grant execute on function public.check_pin(text, text) to anon;
grant execute on function public.save_config(text, text, jsonb) to anon;
grant execute on function public.change_pin(text, text, text) to anon;
grant execute on function public.push_events(text, text, jsonb) to anon;
grant execute on function public.pull_events(text, bigint) to anon;
grant execute on function public.save_push_sub(text, text, jsonb) to anon;
