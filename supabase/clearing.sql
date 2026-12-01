-- The Clearing: 3 to 30 days after posting, an author can say how things are.
-- Everyone who opened an umbrella on that story sees the answer. Safe to re-run.
-- The table has no policies: it is reachable only through these functions, which
-- never return an author id.
create table if not exists public.story_clearings (
  story_id uuid primary key references public.stories(id) on delete cascade,
  outcome text not null check (outcome in ('better','same','heavier')),
  created_at timestamptz not null default now()
);
alter table public.story_clearings enable row level security;
revoke all on table public.story_clearings from public, anon, authenticated;

create or replace function public.clearing_prompts()
returns table(story_id uuid, body text)
language sql stable security definer set search_path = '' as $$
  select s.id, s.text from public.stories s
  join public.story_authors sa on sa.story_id = s.id
  where sa.author_id = auth.uid() and s.state = 'live'
    and s.created_at between now() - interval '30 days' and now() - interval '3 days'
    and not exists (select 1 from public.story_clearings c where c.story_id = s.id)
  order by s.created_at desc limit 3
$$;

create or replace function public.answer_clearing(sid uuid, result text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.stories s join public.story_authors sa on sa.story_id = s.id
    where s.id = sid and sa.author_id = auth.uid() and s.state = 'live'
      and s.created_at between now() - interval '30 days' and now() - interval '3 days'
  ) then
    raise exception using message = 'not_available';
  end if;
  insert into public.story_clearings (story_id, outcome) values (sid, result)
  on conflict (story_id) do nothing;
end $$;

create or replace function public.clearings_heard()
returns table(story_id uuid, body text, outcome text)
language sql stable security definer set search_path = '' as $$
  select s.id, s.text, c.outcome from public.story_clearings c
  join public.stories s on s.id = c.story_id
  join public.umbrellas u on u.story_id = s.id and u.user_id = auth.uid()
  where s.state = 'live' and c.created_at > now() - interval '14 days'
  order by c.created_at desc limit 10
$$;

revoke all on function public.clearing_prompts() from public, anon;
revoke all on function public.answer_clearing(uuid, text) from public, anon;
revoke all on function public.clearings_heard() from public, anon;
grant execute on function public.clearing_prompts() to authenticated;
grant execute on function public.answer_clearing(uuid, text) to authenticated;
grant execute on function public.clearings_heard() to authenticated;
