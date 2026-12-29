-- Additive changes only. Authorisation uses the existing BABM identities and moderator list.
create table public.babm_bookmarks (
 user_id uuid not null default auth.uid() references auth.users on delete cascade,
 post_id uuid not null references public.babm_community_posts on delete cascade,
 created_at timestamptz not null default now(), primary key(user_id,post_id)
);
create index babm_bookmarks_post_idx on public.babm_bookmarks(post_id);
create table public.babm_follows (
 user_id uuid not null default auth.uid() references auth.users on delete cascade,
 creator_id uuid not null references public.babm_community_profiles on delete cascade,
 created_at timestamptz not null default now(), primary key(user_id,creator_id), check(user_id<>creator_id)
);
create index babm_follows_creator_idx on public.babm_follows(creator_id);
alter table public.babm_bookmarks enable row level security;
alter table public.babm_follows enable row level security;
revoke all on public.babm_bookmarks, public.babm_follows from public,anon,authenticated;
grant select,delete on public.babm_bookmarks, public.babm_follows to authenticated;
grant insert(post_id) on public.babm_bookmarks to authenticated;
grant insert(creator_id) on public.babm_follows to authenticated;
create policy own_saves on public.babm_bookmarks to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()) and exists(select 1 from public.babm_community_posts p where p.id=post_id and p.deleted_at is null));
create policy own_follows on public.babm_follows to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
-- Only public-facing details. No attendee or practitioner records, no uploads.
create table public.babm_discovery (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users on delete cascade,
 kind text not null check(kind in ('business','event')),
 title text not null check(char_length(trim(title)) between 3 and 80),
 category text not null check(char_length(trim(category)) between 2 and 60),
 city text not null check(char_length(trim(city)) between 2 and 70),
 country text not null check(char_length(trim(country)) between 2 and 70),
 description text not null check(char_length(trim(description)) between 12 and 700),
 website text not null check(website ~ '^https://[A-Za-z0-9.-]+[.][A-Za-z]{2,}(/[^[:space:]]*)?$' and char_length(website)<=400),
 starts_at timestamptz, online boolean not null default false,
 created_at timestamptz not null default now(),
 status text not null default 'pending' check(status in ('pending','approved','declined')),
 check ((kind='event')=(starts_at is not null))
);
create index babm_discovery_owner_idx on public.babm_discovery(owner_id);
create index babm_discovery_browse_idx on public.babm_discovery(status,kind,starts_at);
create unique index babm_one_pending on public.babm_discovery(owner_id,kind) where status='pending';
alter table public.babm_discovery enable row level security;
revoke all on public.babm_discovery from public,anon,authenticated;
grant select(id,kind,title,category,city,country,description,website,starts_at,online,status) on public.babm_discovery to anon,authenticated;
grant insert(kind,title,category,city,country,description,website,starts_at,online),update(status),delete on public.babm_discovery to authenticated;
create policy approved on public.babm_discovery for select to anon,authenticated using(status='approved');
create policy own_or_review on public.babm_discovery for select to authenticated using(owner_id=(select auth.uid()) or exists(select 1 from public.babm_community_moderators where user_id=(select auth.uid())));
create policy submit on public.babm_discovery for insert to authenticated with check(owner_id=(select auth.uid()) and status='pending' and (starts_at is null or starts_at>now()));
create policy withdraw on public.babm_discovery for delete to authenticated using(owner_id=(select auth.uid()));
create policy review on public.babm_discovery for update to authenticated using(exists(select 1 from public.babm_community_moderators where user_id=(select auth.uid()))) with check(status in ('approved','declined') and exists(select 1 from public.babm_community_moderators where user_id=(select auth.uid())));
