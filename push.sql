-- Bookou · notificações (rode no SQL Editor, depois do schema.sql)

-- aparelhos que aceitaram receber avisos
create table if not exists public.push_subscriptions (
  endpoint   text primary key,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  p256dh     text not null,
  auth       text not null,
  ua         text,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
create policy "push: ler os meus"   on public.push_subscriptions for select to authenticated using ((select auth.uid()) = user_id);
create policy "push: criar os meus" on public.push_subscriptions for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "push: editar os meus" on public.push_subscriptions for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "push: apagar os meus" on public.push_subscriptions for delete to authenticated using ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.push_subscriptions to authenticated;

-- avisos já enviados (para não repetir); só a função mexe aqui
create table if not exists public.push_sent (
  user_id uuid not null references auth.users(id) on delete cascade,
  key     text not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.push_sent enable row level security;

-- a função roda com a chave de serviço
grant select on public.items to service_role;
grant select, insert, update, delete on public.push_subscriptions to service_role;
grant select, insert, delete on public.push_sent to service_role;
