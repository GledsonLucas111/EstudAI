import { randomUUID } from 'node:crypto'
import { Preference } from 'mercadopago'
import { NextResponse } from 'next/server'
import { clienteMercadoPago, urlBase } from '../../lib/mercadopago'
import { produtoPadrao } from '../../lib/products'

const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function POST(req: Request) {
  const corpo = await req.json().catch(() => null)
  const nome = String(corpo?.nome ?? '').trim()
  const email = String(corpo?.email ?? '').trim().toLowerCase()

  if (nome.length < 2 || nome.length > 100) {
    return NextResponse.json({ erro: 'Informe seu nome completo.' }, { status: 400 })
  }
  if (!emailValido.test(email) || email.length > 200) {
    return NextResponse.json({ erro: 'Informe um e-mail válido.' }, { status: 400 })
  }

  const produto = produtoPadrao // preço definido no servidor
  const base = urlBase()
  const https = base.startsWith('https://')

  try {
    const preferencia = await new Preference(clienteMercadoPago()).create({
      body: {
        items: [
          {
            id: produto.id,
            title: produto.nome,
            description: produto.descricao,
            category_id: 'virtual_goods',
            quantity: 1,
            currency_id: 'BRL',
            unit_price: produto.preco,
          },
        ],
        payer: { email, name: nome },
        // O e-mail do formulário é quem recebe o acesso, mesmo que a conta
        // do Mercado Pago de quem paga use outro e-mail.
        metadata: { email, nome, produto_id: produto.id },
        external_reference: `estudai-${randomUUID()}`,
        statement_descriptor: 'ESTUDAI',
        back_urls: {
          success: `${base}/checkout/retorno?resultado=sucesso`,
          pending: `${base}/checkout/retorno?resultado=pendente`,
          failure: `${base}/checkout/retorno?resultado=falha`,
        },
        // O Mercado Pago só aceita auto_return e notification_url com URL pública https.
        ...(https
          ? { auto_return: 'approved' as const, notification_url: `${base}/api/webhooks/mercadopago` }
          : {}),
      },
    })

    if (!preferencia.init_point) throw new Error('Mercado Pago não retornou o link de pagamento')
    return NextResponse.json({ url: preferencia.init_point })
  } catch (e) {
    console.error('[checkout] falha ao criar preferência', e)
    return NextResponse.json(
      { erro: 'Não foi possível iniciar o pagamento. Tente novamente em instantes.' },
      { status: 502 },
    )
  }
}
