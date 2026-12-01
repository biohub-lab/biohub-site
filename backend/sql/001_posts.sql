-- Criação da tabela de posts e do bucket de fotos no Supabase (rodado em 29/11/2026 direto no tableeditor do subapase)


--  Isso paga a tabela se já existir (cuidado: limpa os posts salvos)
drop table if exists public.posts;

create table public.posts (
  id            uuid primary key default gen_random_uuid(),
  tipo          text not null check (tipo in ('noticia', 'encontro', 'artigo')),
  titulo        text not null check (char_length(titulo) between 1 and 120),
  texto         text not null check (char_length(texto) between 1 and 5000),

  -- Sera usado em notícia (só data) e encontro (data + local)
  data_evento   date,
  local         text check (char_length(local) <= 120),

  -- Usado quando o post for artigo (não tem foto)
  link_externo  text check (link_externo ~* '^https?://'),
  aluno_autor   text check (char_length(aluno_autor) <= 120),
  orientador    text check (char_length(orientador) <= 120),

  -- Serve para guarda o caminho do arquivo no bucket (ex: "2026/foto.jpg")
  foto_path     text,

  autor_uid     text not null references public.usuarios (uid),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),

  -- Trava para não salvar post faltando campo obrigatório de cada tipo
  constraint posts_noticia_ok  check (tipo <> 'noticia'
    or (data_evento is not null and foto_path is not null)),
  constraint posts_encontro_ok check (tipo <> 'encontro'
    or (data_evento is not null and local is not null and foto_path is not null)),
  constraint posts_artigo_ok   check (tipo <> 'artigo'
    or (link_externo is not null and aluno_autor is not null
        and orientador is not null and foto_path is null))
);

-- Indice para deixar a busca por data e por aba mais rápida
create index posts_criado_em_idx on public.posts (criado_em desc);
create index posts_tipo_idx      on public.posts (tipo);

-- RLS: qualquer visitante pode ler os posts, mas ninguém escreve direto pelo front.
-- Quem insere/edita é o Flask usando a chave secreta do Supabase.
alter table public.posts enable row level security;

create policy "posts_leitura_publica"
  on public.posts for select
  to anon, authenticated
  using (true);

-- Bucket público das capas (MAX 3MB). Upload só rola via URL assinada gerada no Flask.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos-posts', 'fotos-posts', true, 3145728,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;