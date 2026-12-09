# EstudAI

Plataforma de estudos para concursos militares: landing page, compra com **Mercado Pago**, acesso por **Clerk**, banco **Supabase (PostgreSQL)** e geração/verificação de questões por **IA** a partir do edital do aluno.

## O que foi adicionado na área de estudos

1. **Upload de edital (PDF ou texto colado)** em `/estudos/praticar`: a IA verifica se o conteúdo é realmente um edital ou conteúdo programático e extrai as disciplinas e tópicos.
2. **Seleção de matérias e geração com dupla verificação**: o aluno escolhe as disciplinas, quantidade de questões e dificuldade. A IA gera questões originais em lotes e executa uma segunda chamada independente (sem gabarito) para descartar questões divergentes.
3. **Simulado interativo com cronômetro e reporte de erro** em `/estudos/simulado/[id]`: registra respostas, tempo gasto, explicação do gabarito e permite reportar eventuais erros por questão.
4. **Relatório de desempenho** em `/estudos/relatorios`: consolida acertos sobre o volume total de questões, percentual por disciplina, tempo total de prática e histórico de simulados.
5. **WhatsApp e E-mail no rodapé** (`app/SocialLinks.tsx`): basta preencher as variáveis no `.env.local` para ativar os links.

## Configuração

```bash
npm install
cp .env.example .env.local   # preencha as chaves
npm run dev
```

### 1. Supabase (PostgreSQL)
1. Crie um projeto em [supabase.com](https://supabase.com).
2. Abra o **SQL Editor** e execute o arquivo `supabase/schema.sql`.
3. Em *Project Settings > API*, copie a URL e a **service_role key** para `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` no `.env.local`.

### 2. Inteligência Artificial (Gemini gratuito por padrão)
1. Gere uma chave gratuita no [Google AI Studio](https://aistudio.google.com/apikey).
2. No `.env.local`, configure:
   ```env
   AI_PROVIDER=gemini
   AI_MODEL=gemini-2.5-flash
   AI_API_KEY=sua_chave_aqui
   ```
3. **Para trocar de IA no futuro**, basta alterar `AI_PROVIDER` (`gemini`, `anthropic` ou `openai-compatible`), `AI_MODEL`, `AI_API_KEY` e (se necessário) `AI_BASE_URL` — sem mexer no código.

### 3. Limites de uso (pronto para ativar)
Por padrão, `LIMITES_ATIVOS=false` para facilitar seus testes. Quando for abrir para alunos, altere para `LIMITES_ATIVOS=true` e ajuste `LIMITE_EDITAIS_DIA`, `LIMITE_QUESTOES_DIA` e `LIMITE_QUESTOES_POR_SIMULADO` no `.env.local`.

### 4. WhatsApp e E-mail no rodapé
Preencha no `.env.local`:
```env
NEXT_PUBLIC_SUPORTE_WHATSAPP=5511999999999
NEXT_PUBLIC_SUPORTE_EMAIL=contato@seudominio.com.br
```
# Estud_AI
