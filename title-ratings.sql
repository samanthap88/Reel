-- Run in Supabase after library.sql and friends.sql.
begin;
alter table public.reel_posts add column if not exists title_id text
 check (title_id ~ '^(movie|tv)-[1-9][0-9]*$');
grant insert(title_id) on public.reel_posts to authenticated;
create index if not exists reel_title_scores on public.reel_posts(title_id,author,created_at desc);

-- Only attach an old post when the author's library gives a unique match.
with matches as (
 select p.id, min(e->>'id') as title_id
 from public.reel_posts p join public.reel_libraries l on l.owner=p.author
 cross join lateral jsonb_array_elements(l.entries) e
 where p.title_id is null and e->>'title'=p.title and e->>'year'=p.year
 and e->>'type'=p.kind and e->>'id' ~ '^(movie|tv)-[1-9][0-9]*$'
 group by p.id having count(distinct e->>'id')=1
)
update public.reel_posts p set title_id=m.title_id from matches m where m.id=p.id;

-- Cross-user access is limited to a single aggregate. No private library reads.
create or replace function public.reel_community_score(target text)
returns table(average numeric, voters bigint)
language sql stable security definer set search_path=''
as $$
 select round(avg(latest.rating),1),count(*) from (
 select distinct on (p.author) p.rating from public.reel_posts p
 where p.title_id=target
 order by p.author,p.created_at desc,p.id desc
 ) latest
$$;
revoke all on function public.reel_community_score(text) from public,anon;
grant execute on function public.reel_community_score(text) to authenticated;
commit;
