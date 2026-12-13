-- Run after library.sql and friends.sql. Read only deliberately shared bookmarks.
begin;
create or replace function public.reel_friend_bookmarks()
returns table(author uuid,handle text,title_id text,title text,kind text,poster text,year text,created_at text)
language sql stable security definer set search_path=''
as $$
 select l.owner,p.handle,e->>'id',e->>'title',e->>'type',e->>'poster',e->>'year',e->>'sharedBookmarkAt'
 from public.reel_friends f
 join public.reel_profiles p on p.id=case when f.sender=auth.uid() then f.recipient else f.sender end
 join public.reel_libraries l on l.owner=p.id
 cross join lateral jsonb_array_elements(l.entries) e
 where f.accepted and auth.uid() in (f.sender,f.recipient)
 and e->>'tier'='-1' and e->>'id' ~ '^(movie|tv)-[1-9][0-9]*$'
 and e->>'sharedBookmarkAt' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9:.]+Z$'
 order by e->>'sharedBookmarkAt' desc limit 100
$$;
revoke all on function public.reel_friend_bookmarks() from public,anon;
grant execute on function public.reel_friend_bookmarks() to authenticated;
commit;
