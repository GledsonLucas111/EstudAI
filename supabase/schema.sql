
create extension if not exists "pgcrypto";

create table if not exists public.editais (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  titulo text not null,
  orgao text,
  origem text not null check (origem in ('pdf', 'texto')),
  disciplinas jsonb not null default '[]'::jsonb,
  criado_em timestamptz not null default now()
);

create index if not exists idx_editais_user_id on public.editais (user_id, criado_em desc);

create table if not exists public.simulados (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  edital_id uuid references public.editais(id) on delete set null,
  titulo text not null,
  disciplinas_selecionadas text[] not null default '{}',
  dificuldade text not null default 'medio' check (dificuldade in ('facil', 'medio', 'dificil', 'misto')),
  total_questoes integer not null default 0,
  acertos integer not null default 0,
  erros integer not null default 0,
  percentual_acerto numeric(5,2) not null default 0,
  tempo_total_segundos integer not null default 0,
  status text not null default 'em_andamento' check (status in ('em_andamento', 'concluido')),
  iniciado_em timestamptz not null default now(),
  concluido_em timestamptz
);

create index if not exists idx_simulados_user_id on public.simulados (user_id, iniciado_em desc);
create index if not exists idx_simulados_edital_id on public.simulados (edital_id);

create table if not exists public.questoes (
  id uuid primary key default gen_random_uuid(),
  simulado_id uuid not null references public.simulados(id) on delete cascade,
  user_id text not null,
  ordem integer not null,
  disciplina text not null,
  topico text,
  enunciado text not null,
  alternativas jsonb not null, 
  gabarito text not null check (gabarito in ('A', 'B', 'C', 'D', 'E')),
  explicacao text not null,
  verificada_ia boolean not null default true,
  resposta_usuario text check (resposta_usuario in ('A', 'B', 'C', 'D', 'E')),
  correta boolean,
  respondida_em timestamptz,
  criado_em timestamptz not null default now()
);

create index if not exists idx_questoes_simulado_id on public.questoes (simulado_id, ordem asc);
create index if not exists idx_questoes_user_id on public.questoes (user_id, criado_em desc);

create table if not exists public.reportes_questoes (
  id uuid primary key default gen_random_uuid(),
  questao_id uuid not null references public.questoes(id) on delete cascade,
  user_id text not null,
  motivo text not null,
  comentario text,
  criado_em timestamptz not null default now()
);

create index if not exists idx_reportes_questao_id on public.reportes_questoes (questao_id);
