-- Gabre DJ · tabela única de dados por usuário
create table if not exists public.items (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id         text not null,
  kind       text not null,
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.items enable row level security;

-- projetos novos do Supabase não liberam tabelas novas para a API sozinhos
grant select, insert, update, delete on public.items to authenticated;

create policy "items: ler os meus"      on public.items for select to authenticated using ((select auth.uid()) = user_id);
create policy "items: criar os meus"    on public.items for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "items: editar os meus"   on public.items for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "items: apagar os meus"   on public.items for delete to authenticated using ((select auth.uid()) = user_id);

-- sincronização ao vivo entre celular e computador
alter table public.items replica identity full;
alter publication supabase_realtime add table public.items;
