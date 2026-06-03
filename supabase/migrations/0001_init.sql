-- ============================================================
-- G12++ Question Writer — schema, RLS, privileges, storage
-- Single migration file.
-- ============================================================

-- ---------- Enums ----------
create type user_role        as enum ('admin', 'freelancer');
create type question_type    as enum ('mcq', 'short_answer', 'extended_response', 'data_interpretation');
create type difficulty_band  as enum ('foundation', 'intermediate', 'higher');
create type item_status      as enum ('draft', 'assigned', 'submitted', 'returned', 'approved');
create type review_decision  as enum ('approved', 'returned');

-- ---------- Tables ----------
create table profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text not null default '',
  email       text not null default '',
  role        user_role not null default 'freelancer',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table skills (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table items (
  id                     uuid primary key default gen_random_uuid(),
  title                  text not null,
  question_type          question_type not null,
  required_skill_id      uuid references skills(id),
  difficulty_band        difficulty_band not null,
  spec                   text not null default '',
  assigned_freelancer_id uuid references profiles(id),
  status                 item_status not null default 'draft',
  created_by             uuid references profiles(id),
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

create table submissions (
  id            uuid primary key default gen_random_uuid(),
  item_id       uuid not null references items(id) on delete cascade,
  freelancer_id uuid not null references profiles(id),
  file_path     text not null,
  file_name     text not null,
  version       int  not null default 1,
  submitted_at  timestamptz not null default now(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint submissions_item_version_unique unique (item_id, version)
);

create table reviews (
  id            uuid primary key default gen_random_uuid(),
  submission_id uuid not null references submissions(id) on delete cascade,
  reviewer_id   uuid references profiles(id),
  decision      review_decision not null,
  comments      text not null default '',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table questions (
  id              uuid primary key default gen_random_uuid(),
  item_id         uuid not null references items(id),
  submission_id   uuid not null references submissions(id),
  question_type   question_type not null,
  difficulty_band difficulty_band not null,
  skill_id        uuid references skills(id),
  topic_tags      text[] not null default '{}',
  file_path       text not null,
  file_name       text not null,
  approved_by     uuid references profiles(id),
  approved_at     timestamptz not null default now(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- ============================================================
-- Functions & triggers
-- Every SECURITY DEFINER function is hardened with
-- `set search_path = ''` and fully-qualified object names.
-- ============================================================

-- Role check — bypasses profiles RLS (no recursion)
create or replace function public.is_admin()
returns boolean
language sql security definer set search_path = '' stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'::public.user_role
  );
$$;

-- updated_at touch
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end; $$;

create trigger t_profiles_touch    before update on profiles    for each row execute function public.touch_updated_at();
create trigger t_skills_touch      before update on skills      for each row execute function public.touch_updated_at();
create trigger t_items_touch       before update on items       for each row execute function public.touch_updated_at();
create trigger t_submissions_touch before update on submissions for each row execute function public.touch_updated_at();
create trigger t_reviews_touch     before update on reviews     for each row execute function public.touch_updated_at();
create trigger t_questions_touch   before update on questions   for each row execute function public.touch_updated_at();

-- New auth user -> profile (always defaults to freelancer)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'freelancer'::public.user_role
  );
  return new;
end; $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Derive draft/assigned from assignment.
-- COLUMN-SCOPED: fires only on INSERT or on UPDATE OF assigned_freelancer_id,
-- so a spec-only edit never fires it.
-- PHASE GUARD: on UPDATE, bails out unless the item is still draft/assigned,
-- so an edit touching both spec and assignee on a submitted/returned/approved
-- item can never reset it.
-- This is the ONLY writer of 'draft'/'assigned'; clients cannot write
-- items.status at all (column privilege revoked below).
create or replace function public.handle_item_status()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.status := case
      when new.assigned_freelancer_id is not null then 'assigned'::public.item_status
      else 'draft'::public.item_status end;
    return new;
  end if;

  -- UPDATE OF assigned_freelancer_id only.
  if old.status not in ('draft'::public.item_status, 'assigned'::public.item_status) then
    return new;  -- phase guard: never touch a mid-/post-workflow item
  end if;

  new.status := case
    when new.assigned_freelancer_id is not null then 'assigned'::public.item_status
    else 'draft'::public.item_status end;
  return new;
end; $$;

create trigger t_item_status
  before insert or update of assigned_freelancer_id on items
  for each row execute function public.handle_item_status();

-- Submission: auto-version (BEFORE) + flip item to submitted (AFTER).
-- before_new_submission is SECURITY DEFINER so its max(version) scan sees ALL
-- rows for the item (not the freelancer's RLS-filtered view) — so a reassigned
-- item can't produce a UNIQUE(item_id, version) collision from a stale max.
create or replace function public.before_new_submission()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select coalesce(max(version), 0) + 1 into new.version
  from public.submissions where item_id = new.item_id;
  return new;
end; $$;

create or replace function public.after_new_submission()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.items set status = 'submitted'::public.item_status, updated_at = now()
  where id = new.item_id;
  return new;
end; $$;

create trigger t_submission_version before insert on submissions
  for each row execute function public.before_new_submission();
create trigger t_submission_status  after insert on submissions
  for each row execute function public.after_new_submission();

-- Review: set returned/approved + insert bank row on approval.
-- STATE GUARD: only an item currently 'submitted' can be reviewed; otherwise
-- raise. This makes a double-insert of a review unable to create a duplicate
-- questions row (the second review hits a non-'submitted' item and aborts).
-- This is the ONLY writer of 'approved'/'returned' and the ONLY inserter into
-- public.questions.
create or replace function public.handle_review()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_sub  public.submissions%rowtype;
  v_item public.items%rowtype;
begin
  select * into v_sub  from public.submissions where id = new.submission_id;
  select * into v_item from public.items       where id = v_sub.item_id;

  if v_item.status <> 'submitted'::public.item_status then
    raise exception 'Cannot review item % in status % (expected submitted)',
      v_item.id, v_item.status;
  end if;

  if new.decision = 'approved'::public.review_decision then
    update public.items set status = 'approved'::public.item_status, updated_at = now()
    where id = v_item.id;

    insert into public.questions (
      item_id, submission_id, question_type, difficulty_band, skill_id,
      file_path, file_name, approved_by, approved_at
    ) values (
      v_item.id, v_sub.id, v_item.question_type, v_item.difficulty_band,
      v_item.required_skill_id, v_sub.file_path, v_sub.file_name,
      new.reviewer_id, now()
    );
  else
    update public.items set status = 'returned'::public.item_status, updated_at = now()
    where id = v_item.id;
  end if;
  return new;
end; $$;

create trigger t_handle_review after insert on reviews
  for each row execute function public.handle_review();

-- ============================================================
-- Table/column privileges — the hard wall for the two invariants
-- ============================================================

-- items: clients may write ONLY these columns.
--   INSERT granted: title, question_type, required_skill_id, difficulty_band,
--                   spec, assigned_freelancer_id, created_by
--   UPDATE granted: title, question_type, required_skill_id, difficulty_band,
--                   spec, assigned_freelancer_id, updated_at
--   NOT granted (either op): id, status, created_at  -> status is trigger-only.
revoke insert, update on public.items from authenticated, anon;
grant insert (title, question_type, required_skill_id, difficulty_band,
              spec, assigned_freelancer_id, created_by) on public.items to authenticated;
grant update (title, question_type, required_skill_id, difficulty_band,
              spec, assigned_freelancer_id, updated_at) on public.items to authenticated;

-- questions: clients get NO write path at all (insert is trigger-only).
revoke insert, update, delete on public.questions from authenticated, anon;

-- ============================================================
-- Row Level Security
-- ============================================================
alter table profiles    enable row level security;
alter table skills      enable row level security;
alter table items       enable row level security;
alter table submissions enable row level security;
alter table reviews     enable row level security;
alter table questions   enable row level security;

-- profiles: self-read; admin reads all; only admin updates (no self role-escalation)
create policy profiles_select on profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy profiles_update_admin on profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- skills: any authenticated reads; admin manages
create policy skills_select on skills for select to authenticated using (true);
create policy skills_admin  on skills for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- items: admin all; freelancer reads only items assigned to them
create policy items_select_admin on items for select to authenticated
  using (public.is_admin());
create policy items_select_own on items for select to authenticated
  using (assigned_freelancer_id = auth.uid());
create policy items_insert_admin on items for insert to authenticated
  with check (public.is_admin());
create policy items_update_admin on items for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy items_delete_admin on items for delete to authenticated
  using (public.is_admin());

-- submissions: admin reads all; freelancer reads own; freelancer inserts own
-- (only for an item assigned to them and awaiting work) — the ONE freelancer write
create policy submissions_select_admin on submissions for select to authenticated
  using (public.is_admin());
create policy submissions_select_own on submissions for select to authenticated
  using (freelancer_id = auth.uid());
create policy submissions_insert_own on submissions for insert to authenticated
  with check (
    freelancer_id = auth.uid()
    and exists (
      select 1 from items i
      where i.id = item_id
        and i.assigned_freelancer_id = auth.uid()
        and i.status in ('assigned'::item_status, 'returned'::item_status)
    )
  );

-- reviews: admin reads all + inserts; freelancer reads reviews on own submissions
create policy reviews_select_admin on reviews for select to authenticated
  using (public.is_admin());
create policy reviews_select_own on reviews for select to authenticated
  using (exists (
    select 1 from submissions s
    where s.id = submission_id and s.freelancer_id = auth.uid()
  ));
create policy reviews_insert_admin on reviews for insert to authenticated
  with check (public.is_admin());

-- questions (the bank): admin read only; NO write policy exists
create policy questions_select_admin on questions for select to authenticated
  using (public.is_admin());

-- ============================================================
-- Storage: private 'submissions' bucket
-- path convention: {user_id}/{item_id}/{filename}
-- ============================================================
insert into storage.buckets (id, name, public)
values ('submissions', 'submissions', false)
on conflict (id) do nothing;

create policy storage_submissions_insert_own on storage.objects for insert to authenticated
  with check (
    bucket_id = 'submissions'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy storage_submissions_read on storage.objects for select to authenticated
  using (
    bucket_id = 'submissions'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );
