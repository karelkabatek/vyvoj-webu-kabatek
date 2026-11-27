-- Měření návštěvnosti bez cookies. Spusť po schema.sql.
create table page_events (
  id       bigint generated always as identity primary key,
  site_id  uuid not null references sites on delete cascade,
  ts       timestamptz not null default now(),
  path     text,
  referrer text,
  visitor  text                       -- náhodné ID na jednu relaci (sessionStorage), ne osobní údaj
);
create index on page_events (site_id, ts desc);

alter table page_events enable row level security;
create policy pe_insert on page_events for insert to anon, authenticated with check (true);
create policy pe_view   on page_events for select to authenticated using (is_member(site_id));

-- Řada pro graf: p_unit = hour | day | week | month | year. Běží jako volající, takže platí RLS.
create or replace function analytics_series(p_site uuid, p_unit text, p_count int)
returns table(bucket timestamptz, views bigint, visitors bigint)
language plpgsql stable as $$
declare step interval;
begin
  step := case p_unit when 'hour' then interval '1 hour' when 'day' then interval '1 day'
          when 'week' then interval '1 week' when 'month' then interval '1 month'
          when 'year' then interval '1 year' end;
  if step is null then raise exception 'neplatná jednotka'; end if;
  if p_count < 1 or p_count > 120 then raise exception 'neplatný počet'; end if;
  return query
    select b.bucket, count(e.id)::bigint, count(distinct e.visitor)::bigint
    from generate_series(date_trunc(p_unit, now(), 'Europe/Prague') - step * (p_count - 1),
                         date_trunc(p_unit, now(), 'Europe/Prague'), step) as b(bucket)
    left join page_events e on e.site_id = p_site and e.ts >= b.bucket and e.ts < b.bucket + step
    group by b.bucket order by b.bucket;
end $$;
