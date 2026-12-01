-- Lets "I'm safe, continue" post a story AND flag it to moderators.
-- Run only when a moderator is on call. Until then the app hides that button.
-- No reporter_id is stored, so an anonymous author stays anonymous.
create or replace function public.crisis_flag_ready() returns boolean
language sql stable set search_path = '' as $$ select true $$;

create or replace function public.flag_crisis_story(sid uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.story_authors where story_id = sid and author_id = auth.uid()) then
    raise exception using message = 'not_your_story';
  end if;
  if not exists (select 1 from public.reports where target_id = sid and reason = 'crisis' and reporter_id is null) then
    insert into public.reports (target_type, target_id, reporter_id, reason)
    values ('story', sid, null, 'crisis');
  end if;
end $$;

revoke all on function public.crisis_flag_ready() from public, anon;
revoke all on function public.flag_crisis_story(uuid) from public, anon;
grant execute on function public.crisis_flag_ready() to authenticated;
grant execute on function public.flag_crisis_story(uuid) to authenticated;
