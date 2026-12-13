-- Return only bookmarks deliberately shared with accepted friends.
begin;
create or replace function public.reel_friend_watchlist(friend_id uuid)
returns table(title_id text,title text,kind text,poster text,year text,created_at text)
language sql stable security definer set search_path=''
as $$
 select e->>'id',e->>'title',e->>'type',e->>'poster',e->>'year',e->>'sharedBookmarkAt'
 from public.reel_libraries l
 cross join lateral jsonb_array_elements(l.entries) e
 where l.owner=friend_id and exists(select 1 from public.reel_friends f
 where f.accepted and ((f.sender=auth.uid() and f.recipient=friend_id)
 or (f.recipient=auth.uid() and f.sender=friend_id)))
 and e->>'tier'='-1' and e->>'id' ~ '^(movie|tv)-[1-9][0-9]*$'
 and e->>'sharedBookmarkAt' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9:.]+Z$'
 order by e->>'sharedBookmarkAt' desc,e->>'id'
$$;
revoke all on function public.reel_friend_watchlist(uuid) from public,anon;
grant execute on function public.reel_friend_watchlist(uuid) to authenticated;
commit;
