-- Run after title-ratings.sql. Return only the ordering of shared titles.
begin;
create or replace function public.reel_shared_order(friend_id uuid)
returns table(title_id text)
language sql stable security definer set search_path=''
as $$
 select e.value->>'id'
 from public.reel_libraries l
 cross join lateral jsonb_array_elements(l.entries) with ordinality e(value,idx)
 where l.owner=friend_id and e.value->>'tier' in ('0','1','2')
 and exists(select 1 from public.reel_friends f where f.accepted and
 ((f.sender=auth.uid() and f.recipient=friend_id) or
 (f.recipient=auth.uid() and f.sender=friend_id)))
 and exists(select 1 from public.reel_posts p
 where p.author=friend_id and p.title_id=e.value->>'id')
 order by e.idx
$$;
revoke all on function public.reel_shared_order(uuid) from public,anon;
grant execute on function public.reel_shared_order(uuid) to authenticated;
commit;
