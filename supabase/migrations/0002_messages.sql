-- ============================================================
-- G12++ — per-item conversation between the admin and the
-- assigned freelancer. Added to support the design's
-- "Conversation" panel. RLS mirrors the existing model.
-- ============================================================

create table messages (
  id          uuid primary key default gen_random_uuid(),
  item_id     uuid not null references items(id) on delete cascade,
  sender_id   uuid not null references profiles(id),
  body        text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index messages_item_id_idx on messages (item_id, created_at);

create trigger t_messages_touch before update on messages
  for each row execute function public.touch_updated_at();

alter table messages enable row level security;

-- Read: admin sees all; freelancer sees messages on items assigned to them.
create policy messages_select_admin on messages for select to authenticated
  using (public.is_admin());
create policy messages_select_own on messages for select to authenticated
  using (exists (
    select 1 from items i
    where i.id = item_id and i.assigned_freelancer_id = auth.uid()
  ));

-- Write: must be the sender, and either admin or the item's assignee.
-- No update/delete policies -> messages are immutable (like reviews).
create policy messages_insert on messages for insert to authenticated
  with check (
    sender_id = auth.uid()
    and (
      public.is_admin()
      or exists (
        select 1 from items i
        where i.id = item_id and i.assigned_freelancer_id = auth.uid()
      )
    )
  );
