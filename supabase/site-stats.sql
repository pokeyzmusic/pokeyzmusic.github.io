-- Statistiques du site pokeyz.fr (visites et clics), lisibles seulement sur pokeyz.fr/admin/
-- par un compte listé dans la table admins (le même que la page admin d'ASCENT).
-- À exécuter une fois dans Supabase : SQL Editor → New query → coller tout ce fichier → Run.
-- Aucune adresse IP n'est enregistrée ; les événements de plus de 13 mois sont effacés.

create table if not exists public.site_events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  kind text not null check (kind in ('view','click')),
  path text, target text, href text, section text,
  ref text, src text, device text, lang text,
  sid text, vid text
);
create index if not exists site_events_at on public.site_events (at);
create index if not exists site_events_sid on public.site_events (sid, at);
alter table public.site_events enable row level security;
revoke all on public.site_events from anon, authenticated;

-- Appelée par le site pour chaque page vue et chaque clic (seule porte d'entrée publique : écrire, jamais lire).
create or replace function public.track_site(
  p_kind text, p_path text default null, p_target text default null, p_href text default null,
  p_section text default null, p_ref text default null, p_src text default null,
  p_device text default null, p_lang text default null, p_sid text default null, p_vid text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_kind is null or p_kind not in ('view','click') then return; end if;
  -- garde-fou contre l'abus : 300 événements par heure et par visite au plus
  if p_sid is not null and (select count(*) from site_events where sid = left(p_sid, 40) and at > now() - interval '1 hour') >= 300 then return; end if;
  insert into site_events(kind, path, target, href, section, ref, src, device, lang, sid, vid)
  values (p_kind, left(p_path, 200), left(p_target, 120), left(p_href, 300), left(p_section, 40), left(p_ref, 120),
          left(p_src, 80), left(p_device, 10), left(p_lang, 10), left(p_sid, 40), left(p_vid, 40));
end $$;
revoke execute on function public.track_site(text,text,text,text,text,text,text,text,text,text,text) from public;
grant execute on function public.track_site(text,text,text,text,text,text,text,text,text,text,text) to anon, authenticated;

-- Page admin du site : tout le tableau de bord en un appel (p_days = 1 pour aujourd'hui, 7, 30, 90…).
create or replace function public.admin_site_stats(p_days int default 30)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  t0 timestamptz;
  tz constant text := 'Europe/Paris';
  out jsonb;
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  delete from site_events where at < now() - interval '13 months';
  -- p_days = 1 : depuis minuit (heure de Paris) ; sinon les p_days derniers jours, aujourd'hui compris
  t0 := (date_trunc('day', now() at time zone tz) - make_interval(days => greatest(coalesce(p_days, 30), 1) - 1)) at time zone tz;
  with e as (select * from site_events where at >= t0)
  select jsonb_build_object(
    'since', t0,
    'totals', (select jsonb_build_object(
        'views', count(*) filter (where kind = 'view'),
        'clicks', count(*) filter (where kind = 'click'),
        'visits', count(distinct sid),
        'visitors', count(distinct vid)) from e),
    'live', (select count(distinct sid) from site_events where at > now() - interval '5 minutes'),
    'all_time', (select jsonb_build_object('views', count(*) filter (where kind = 'view'), 'visitors', count(distinct vid), 'first', min(at)) from site_events),
    'by_day', coalesce((select jsonb_agg(d order by d->>'day') from (
        select jsonb_build_object('day', to_char(at at time zone tz, 'YYYY-MM-DD'),
          'views', count(*) filter (where kind = 'view'), 'clicks', count(*) filter (where kind = 'click'),
          'visits', count(distinct sid), 'visitors', count(distinct vid)) d
        from e group by to_char(at at time zone tz, 'YYYY-MM-DD')) x), '[]'),
    'by_hour', coalesce((select jsonb_agg(h order by (h->>'h')::int) from (
        select jsonb_build_object('h', extract(hour from at at time zone tz)::int, 'visits', count(distinct sid)) h
        from e group by extract(hour from at at time zone tz)::int) x), '[]'),
    'clicks', coalesce((select jsonb_agg(c) from (
        select target, href, section, count(*) as n, count(distinct sid) as visits
        from e where kind = 'click' group by target, href, section order by n desc limit 60) c), '[]'),
    'pages', coalesce((select jsonb_agg(p) from (
        select path, count(*) as n, count(distinct sid) as visits from e where kind = 'view'
        group by path order by n desc limit 40) p), '[]'),
    'refs', coalesce((select jsonb_agg(r) from (
        select coalesce(ref, 'Accès direct') as ref, count(distinct sid) as visits from e where kind = 'view'
        group by 1 order by visits desc limit 25) r), '[]'),
    'srcs', coalesce((select jsonb_agg(s) from (
        select src, count(distinct sid) as visits from e where kind = 'view' and src is not null
        group by src order by visits desc limit 25) s), '[]'),
    'devices', coalesce((select jsonb_agg(d) from (
        select coalesce(device, '?') as device, count(distinct sid) as visits from e group by 1 order by visits desc) d), '[]'),
    'langs', coalesce((select jsonb_agg(l) from (
        select coalesce(left(lang, 2), '?') as lang, count(distinct sid) as visits from e group by 1 order by visits desc limit 8) l), '[]'),
    'recent', coalesce((select jsonb_agg(r) from (
        select at, kind, path, target, href, ref, device from site_events order by at desc limit 60) r), '[]')
  ) into out;
  return out;
end $$;
revoke execute on function public.admin_site_stats(int) from anon, public;
grant execute on function public.admin_site_stats(int) to authenticated;
