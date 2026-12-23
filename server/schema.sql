-- الصق هذا كله في Supabase: SQL Editor ثم Run. آمن أن تشغّله أكثر من مرة.

-- تقدّم كل طالب: صف واحد، لا يراه ولا يغيّره غيره.
create table if not exists public.progress (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object' and length(data::text) < 1000000),
  updated_at timestamptz not null default now()
);
alter table public.progress enable row level security;
revoke all on public.progress from anon, authenticated;
grant select, insert, update on public.progress to authenticated;
drop policy if exists "own row" on public.progress;
create policy "own row" on public.progress for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create or replace function public.touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists touch on public.progress;
create trigger touch before update on public.progress for each row execute function public.touch();

-- بلاغات الأخطاء: أي زائر يرسل، ولا أحد يقرأ من الموقع. تقرأها أنت من Table Editor.
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  place text not null check (length(place) <= 80),
  lang text not null check (lang in ('ar', 'en')),
  body text not null check (length(body) between 5 and 2000),
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
revoke all on public.reports from anon, authenticated;
grant insert (place, lang, body) on public.reports to anon, authenticated;
drop policy if exists "anyone can report" on public.reports;
create policy "anyone can report" on public.reports for insert to anon, authenticated with check (true);

-- حد للإغراق: 100 بلاغ في الساعة للموقع كله.
create or replace function public.slow_down() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.reports where created_at > now() - interval '1 hour') >= 100 then raise exception 'too many reports'; end if;
  return new;
end $$;
drop trigger if exists slow_down on public.reports;
create trigger slow_down before insert on public.reports for each row execute function public.slow_down();
revoke execute on function public.slow_down() from public, anon, authenticated;

-- زر «احذف الحساب»: يحذف صاحب الطلب فقط، ومعه تقدّمه.
create or replace function public.delete_me() returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke execute on function public.delete_me() from public, anon;
grant execute on function public.delete_me() to authenticated;
