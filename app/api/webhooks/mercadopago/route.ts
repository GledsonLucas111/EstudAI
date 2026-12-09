import { Payment } from 'mercadopago'
import { NextResponse } from 'next/server'
import { liberarAcesso, revogarAcesso } from '../../../lib/liberarAcesso'
import { assinaturaValida, clienteMercadoPago } from '../../../lib/mercadopago'
import { produtoPorId } from '../../../lib/products'

export async function POST(req: Request) {
  const url = new URL(req.url)
  const corpo = await req.json().catch(() => null)

  const tipo = url.searchParams.get('type') ?? url.searchParams.get('topic') ?? corpo?.type ?? corpo?.topic
  const dataId = String(
    url.searchParams.get('data.id') ?? corpo?.data?.id ?? url.searchParams.get('id') ?? '',
  )

  // Só interessam notificações de pagamento; as demais recebem 200 para não serem reenviadas.
  if (tipo !== 'payment' || !dataId) return NextResponse.json({ ok: true, ignorado: true })

  const segredo = process.env.MERCADOPAGO_WEBHOOK_SECRET
  if (segredo) {
    const ok = assinaturaValida({
      xSignature: req.headers.get('x-signature'),
      xRequestId: req.headers.get('x-request-id'),
      dataId,
      segredo,
    })
    if (!ok) return NextResponse.json({ erro: 'assinatura inválida' }, { status: 401 })
  }

  try {
    // Nunca confiamos no corpo da notificação: consultamos o pagamento direto no Mercado Pago.
    const pagamento = await new Payment(clienteMercadoPago()).get({ id: dataId })

    const meta = (pagamento.metadata ?? {}) as Record<string, unknown>
    const email = String(meta.email ?? pagamento.payer?.email ?? '').trim().toLowerCase()
    const produto = produtoPorId(meta.produto_id)
    const pagamentoId = String(pagamento.id)

    if (!email || !produto) {
      console.warn('[mp-webhook] pagamento sem e-mail ou produto reconhecido', pagamentoId)
      return NextResponse.json({ ok: true, ignorado: true })
    }

    if (pagamento.status === 'approved') {
      const valorOk =
        pagamento.currency_id === 'BRL' && (pagamento.transaction_amount ?? 0) >= produto.preco
      if (!valorOk) {
        console.error('[mp-webhook] valor divergente', pagamentoId, pagamento.transaction_amount)
        return NextResponse.json({ ok: true, ignorado: true })
      }
      const resultado = await liberarAcesso({ email, produto, pagamentoId })
      console.info('[mp-webhook] acesso liberado:', resultado, pagamentoId)
    } else if (pagamento.status === 'refunded' || pagamento.status === 'charged_back') {
      const resultado = await revogarAcesso({ email, pagamentoId })
      console.info('[mp-webhook] acesso revogado:', resultado, pagamentoId)
    }

    return NextResponse.json({ ok: true })
  } catch (e) {
    // 500 faz o Mercado Pago tentar de novo mais tarde.
    console.error('[mp-webhook] erro ao processar', dataId, e)
    return NextResponse.json({ erro: 'falha ao processar' }, { status: 500 })
  }
}
