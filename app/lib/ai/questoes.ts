import { chamarIA, extrairJson } from "./providers";
import type {
  AlternativaQuestao,
  DificuldadeSimulado,
  DisciplinaEdital,
  LetraAlternativa,
  QuestaoGerada,
} from "./types";

const LETRAS_VALIDAS: LetraAlternativa[] = ["A", "B", "C", "D", "E"];

const SISTEMA_GERACAO = `Você é um elaborador experiente de questões originais para concursos militares e concursos públicos brasileiros.

REGRAS OBRIGATÓRIAS:
1. Crie questões 100% ORIGINAIS no estilo de provas militares/concursos brasileiros (nunca copie questões reais de provas anteriores).
2. Cada questão deve ter 5 alternativas (A, B, C, D, E), com APENAS UMA alternativa inequivocamente correta.
3. Em Matemática, Física e Química, confira cada conta passo a passo antes de definir o gabarito.
4. Em legislação ou normas, evite inventar números de artigos ou prazos específicos se não tiver certeza absoluta; prefira conceitos e princípios sólidos do tópico.
5. Forneça uma explicação clara e didática justificando o gabarito.

Responda EXCLUSIVAMENTE em JSON válido no formato:
{
  "questoes": [
    {
      "disciplina": "Nome exato da disciplina",
      "topico": "Tópico específico cobrado",
      "enunciado": "Enunciado completo e claro da questão",
      "alternativas": [
        { "letra": "A", "texto": "..." },
        { "letra": "B", "texto": "..." },
        { "letra": "C", "texto": "..." },
        { "letra": "D", "texto": "..." },
        { "letra": "E", "texto": "..." }
      ],
      "gabarito": "C",
      "explicacao": "Explicação passo a passo de por que a alternativa C é a correta."
    }
  ]
}`;

const SISTEMA_VERIFICACAO = `Você é um revisor independente e rigoroso de questões de concursos.
Você receberá uma lista de questões SEM gabarito.
Resolva cada questão de forma completamente independente, faça todos os cálculos ou análises necessárias e indique qual alternativa (A, B, C, D ou E) é a única correta.
Se a questão tiver ambiguidade, mais de uma resposta correta ou nenhuma resposta correta, marque "valida": false.

Responda EXCLUSIVAMENTE em JSON válido no formato:
{
  "resolucoes": [
    {
      "indice": 0,
      "gabaritoEncontrado": "C",
      "valida": true
    }
  ]
}`;

type RawQuestao = {
  disciplina?: string;
  topico?: string;
  enunciado?: string;
  alternativas?: Array<{ letra?: string; texto?: string }>;
  gabarito?: string;
  explicacao?: string;
};

function normalizarLetra(valor: unknown): LetraAlternativa | null {
  if (typeof valor !== "string") return null;
  const letra = valor.trim().toUpperCase().charAt(0) as LetraAlternativa;
  return LETRAS_VALIDAS.includes(letra) ? letra : null;
}

function normalizarQuestoes(lista: RawQuestao[]): QuestaoGerada[] {
  const resultado: QuestaoGerada[] = [];

  for (const q of lista) {
    const gabarito = normalizarLetra(q.gabarito);
    if (!q.enunciado?.trim() || !q.disciplina?.trim() || !gabarito) continue;
    if (!Array.isArray(q.alternativas) || q.alternativas.length < 4) continue;

    const alternativas: AlternativaQuestao[] = [];
    for (const alt of q.alternativas) {
      const letra = normalizarLetra(alt.letra);
      if (letra && alt.texto?.trim()) {
        alternativas.push({ letra, texto: alt.texto.trim() });
      }
    }

    const temGabaritoNasAlternativas = alternativas.some(
      (a) => a.letra === gabarito,
    );
    if (alternativas.length < 4 || !temGabaritoNasAlternativas) continue;

    resultado.push({
      disciplina: q.disciplina.trim(),
      topico: q.topico?.trim() || q.disciplina.trim(),
      enunciado: q.enunciado.trim(),
      alternativas,
      gabarito,
      explicacao:
        q.explicacao?.trim() ||
        "Gabarito conferido conforme o conteúdo programático.",
      verificadaIA: false,
    });
  }

  return resultado;
}

/**
 * Segunda chamada independente: a IA resolve cada questão SEM ver o gabarito.
 * Questões com divergência ou marcadas como inválidas são descartadas.
 */
async function verificarQuestoesIndependentemente(
  candidatas: QuestaoGerada[],
): Promise<{ aprovadas: QuestaoGerada[]; descartadas: number }> {
  if (candidatas.length === 0) return { aprovadas: [], descartadas: 0 };

  const payloadSemGabarito = candidatas.map((q, indice) => ({
    indice,
    disciplina: q.disciplina,
    enunciado: q.enunciado,
    alternativas: q.alternativas,
  }));

  try {
    const resposta = await chamarIA({
      sistema: SISTEMA_VERIFICACAO,
      prompt: `Resolva independentemente cada questão abaixo e retorne o JSON com "resolucoes":

${JSON.stringify(payloadSemGabarito, null, 2)}`,
      temperatura: 0.0,
    });

    const parsed = extrairJson<{
      resolucoes?: Array<{
        indice?: number;
        gabaritoEncontrado?: string;
        valida?: boolean;
      }>;
    }>(resposta);

    const mapa = new Map<
      number,
      { letra: LetraAlternativa | null; valida: boolean }
    >();
    for (const r of parsed.resolucoes ?? []) {
      if (typeof r.indice === "number") {
        mapa.set(r.indice, {
          letra: normalizarLetra(r.gabaritoEncontrado),
          valida: r.valida !== false,
        });
      }
    }

    const aprovadas: QuestaoGerada[] = [];
    let descartadas = 0;

    candidatas.forEach((q, idx) => {
      const veredito = mapa.get(idx);
      if (veredito && veredito.valida && veredito.letra === q.gabarito) {
        aprovadas.push({ ...q, verificadaIA: true });
      } else {
        descartadas += 1;
      }
    });

    return { aprovadas, descartadas };
  } catch (err) {
    console.error("Falha na verificação dupla de questões:", err);
    // Se a verificação falhar por erro temporário de rede, não quebra o fluxo,
    // mas marca verificadaIA como false para transparência.
    return {
      aprovadas: candidatas.map((q) => ({ ...q, verificadaIA: false })),
      descartadas: 0,
    };
  }
}

async function gerarLote(params: {
  tituloConcurso: string;
  disciplinas: DisciplinaEdital[];
  quantidade: number;
  dificuldade: DificuldadeSimulado;
  enunciadosExistentes: string[];
}): Promise<QuestaoGerada[]> {
  const mapaDificuldade: Record<DificuldadeSimulado, string> = {
    facil: "Fácil (conceitos fundamentais e aplicação direta)",
    medio: "Médio (nível padrão de concursos militares)",
    dificil:
      "Difícil (questões exigentes, raciocínio aprofundado e pegadinhas clássicas de banca)",
    misto: "Misto (equilibre questões fáceis, médias e difíceis)",
  };

  const resumoDisciplinas = params.disciplinas
    .map(
      (d) =>
        `- ${d.nome}${d.topicos.length ? `: ${d.topicos.slice(0, 15).join(", ")}` : ""}`,
    )
    .join("\n");

  const evitarRepeticao =
    params.enunciadosExistentes.length > 0
      ? `
Não repita temas/enunciados já criados neste simulado:
${params.enunciadosExistentes.map((e, i) => `${i + 1}. ${e.slice(0, 110)}`).join("\n")}`
      : "";

  const prompt = `Concurso alvo: ${params.tituloConcurso}
Nível de dificuldade: ${mapaDificuldade[params.dificuldade]}
Quantidade exata de questões neste lote: ${params.quantidade}

Disciplinas e tópicos selecionados pelo aluno (distribua as questões de forma equilibrada entre elas):
${resumoDisciplinas}
${evitarRepeticao}

Gere exatamente ${params.quantidade} questões originais e responda somente no JSON especificado.`;

  const resposta = await chamarIA({
    sistema: SISTEMA_GERACAO,
    prompt,
    temperatura: 0.4,
  });

  const parsed = extrairJson<{ questoes?: RawQuestao[] }>(resposta);
  return normalizarQuestoes(parsed.questoes ?? []);
}

export async function gerarQuestoesVerificadas(params: {
  tituloConcurso: string;
  disciplinas: DisciplinaEdital[];
  quantidade: number;
  dificuldade: DificuldadeSimulado;
}): Promise<{ questoes: QuestaoGerada[]; descartadasNaVerificacao: number }> {
  const alvo = Math.max(1, Math.min(30, Math.round(params.quantidade)));
  const tamanhoLote = 5;
  const aprovadas: QuestaoGerada[] = [];
  let descartadasTotal = 0;

  // Gera em lotes pequenos + verificação independente em cada lote
  const maxRodadas = Math.ceil(alvo / tamanhoLote) + 1;
  for (
    let rodada = 0;
    rodada < maxRodadas && aprovadas.length < alvo;
    rodada++
  ) {
    const faltam = alvo - aprovadas.length;
    const pedir = Math.min(tamanhoLote, faltam);

    const candidatas = await gerarLote({
      tituloConcurso: params.tituloConcurso,
      disciplinas: params.disciplinas,
      quantidade: pedir,
      dificuldade: params.dificuldade,
      enunciadosExistentes: aprovadas.map((q) => q.enunciado),
    });

    const { aprovadas: loteOk, descartadas } =
      await verificarQuestoesIndependentemente(candidatas);
    descartadasTotal += descartadas;
    aprovadas.push(...loteOk);
  }

  return {
    questoes: aprovadas.slice(0, alvo),
    descartadasNaVerificacao: descartadasTotal,
  };
}
