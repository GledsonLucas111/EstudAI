import type { ProvedorIA, RequisicaoIA } from './types'

export function obterConfigIA() {
  const provedor = (process.env.AI_PROVIDER || 'gemini').toLowerCase() as ProvedorIA
  const apiKey =
    process.env.AI_API_KEY ||
    process.env.GEMINI_API_KEY ||
    process.env.ANTHROPIC_API_KEY ||
    process.env.OPENAI_API_KEY ||
    ''

  const modelosPadrao: Record<ProvedorIA, string> = {
    gemini: 'gemini-2.5-flash',
    anthropic: 'claude-sonnet-4-5',
    'openai-compatible': 'llama-3.3-70b-versatile',
  }

  const modelo = process.env.AI_MODEL || modelosPadrao[provedor] || 'gemini-2.5-flash'
  const baseUrl = process.env.AI_BASE_URL || 'https://api.openai.com/v1'

  return { provedor, apiKey, modelo, baseUrl }
}

async function chamarGemini(req: RequisicaoIA, apiKey: string, modelo: string): Promise<string> {
  const parts: Array<Record<string, unknown>> = []

  if (req.pdf) {
    parts.push({
      inline_data: {
        mime_type: req.pdf.mimeType,
        data: req.pdf.base64,
      },
    })
  }

  parts.push({ text: req.prompt })

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent?key=${encodeURIComponent(apiKey)}`

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: req.sistema }] },
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: req.temperatura ?? 0.3,
        responseMimeType: 'application/json',
      },
    }),
  })

  if (!res.ok) {
    const detalhe = await res.text().catch(() => '')
    throw new Error(`Erro na API do Gemini (${res.status}): ${detalhe.slice(0, 300)}`)
  }

  const data = await res.json()
  const texto = data?.candidates?.[0]?.content?.parts
    ?.map((p: { text?: string }) => p.text ?? '')
    .join('')

  if (!texto) {
    throw new Error('O Gemini não retornou conteúdo na resposta.')
  }

  return texto
}

async function chamarAnthropic(req: RequisicaoIA, apiKey: string, modelo: string): Promise<string> {
  const content: Array<Record<string, unknown>> = []

  if (req.pdf) {
    content.push({
      type: 'document',
      source: {
        type: 'base64',
        media_type: req.pdf.mimeType,
        data: req.pdf.base64,
      },
    })
  }

  content.push({ type: 'text', text: req.prompt })

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: modelo,
      max_tokens: 4096,
      temperature: req.temperatura ?? 0.3,
      system: req.sistema,
      messages: [{ role: 'user', content }],
    }),
  })

  if (!res.ok) {
    const detalhe = await res.text().catch(() => '')
    throw new Error(`Erro na API da Anthropic (${res.status}): ${detalhe.slice(0, 300)}`)
  }

  const data = await res.json()
  const texto = data?.content
    ?.filter((b: { type?: string }) => b.type === 'text')
    .map((b: { text?: string }) => b.text ?? '')
    .join('')

  if (!texto) {
    throw new Error('A API da Anthropic não retornou texto.')
  }

  return texto
}

async function chamarOpenAICompatible(
  req: RequisicaoIA,
  apiKey: string,
  modelo: string,
  baseUrl: string
): Promise<string> {
  if (req.pdf) {
    throw new Error(
      'O provedor openai-compatible selecionado não suporta leitura direta de PDF. Use AI_PROVIDER=gemini ou AI_PROVIDER=anthropic, ou cole o texto do conteúdo programático.'
    )
  }

  const endpoint = `${baseUrl.replace(/\/$/, '')}/chat/completions`
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: modelo,
      temperature: req.temperatura ?? 0.3,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: req.sistema },
        { role: 'user', content: req.prompt },
      ],
    }),
  })

  if (!res.ok) {
    const detalhe = await res.text().catch(() => '')
    throw new Error(`Erro na API de IA (${res.status}): ${detalhe.slice(0, 300)}`)
  }

  const data = await res.json()
  const texto = data?.choices?.[0]?.message?.content
  if (!texto) {
    throw new Error('O provedor de IA não retornou conteúdo.')
  }

  return texto
}

/**
 * Ponto único de chamada de IA do projeto.
 * Para trocar de provedor ou modelo, basta alterar AI_PROVIDER, AI_MODEL, AI_API_KEY e AI_BASE_URL no .env.local.
 */
export async function chamarIA(req: RequisicaoIA): Promise<string> {
  const { provedor, apiKey, modelo, baseUrl } = obterConfigIA()

  if (!apiKey) {
    throw new Error(
      'Chave de IA não configurada. Defina AI_API_KEY (ou GEMINI_API_KEY) no arquivo .env.local.'
    )
  }

  switch (provedor) {
    case 'gemini':
      return chamarGemini(req, apiKey, modelo)
    case 'anthropic':
      return chamarAnthropic(req, apiKey, modelo)
    case 'openai-compatible':
      return chamarOpenAICompatible(req, apiKey, modelo, baseUrl)
    default:
      throw new Error(`Provedor de IA não suportado: ${provedor}`)
  }
}

/**
 * Extrai e faz parse de JSON retornado pela IA, removendo eventuais blocos markdown ```json ... ```.
 */
export function extrairJson<T>(textoBruto: string): T {
  const limpo = textoBruto
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim()

  try {
    return JSON.parse(limpo) as T
  } catch {
    const inicio = limpo.indexOf('{')
    const fim = limpo.lastIndexOf('}')
    if (inicio !== -1 && fim !== -1 && fim > inicio) {
      return JSON.parse(limpo.slice(inicio, fim + 1)) as T
    }
    throw new Error('Não foi possível interpretar a resposta JSON retornada pela IA.')
  }
}
