import { createHmac, timingSafeEqual } from 'node:crypto'
import { MercadoPagoConfig } from 'mercadopago'

export function clienteMercadoPago() {
  const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN
  if (!accessToken) throw new Error('MERCADOPAGO_ACCESS_TOKEN não configurado')
  return new MercadoPagoConfig({ accessToken })
}

export function urlBase() {
  return (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000').replace(/\/$/, '')
}

/**
 * Valida o cabeçalho x-signature enviado pelo Mercado Pago.
 * Modelo: id:[data.id];request-id:[x-request-id];ts:[ts];  assinado com HMAC-SHA256.
 */
export function assinaturaValida(opts: {
  xSignature: string | null
  xRequestId: string | null
  dataId: string
  segredo: string
}) {
  const { xSignature, xRequestId, dataId, segredo } = opts
  if (!xSignature) return false
  const partes = Object.fromEntries(
    xSignature.split(',').map((p) => {
      const [k, ...v] = p.trim().split('=')
      return [k, v.join('=')]
    }),
  )
  const ts = partes.ts
  const v1 = partes.v1
  if (!ts || !v1) return false

  const id = /^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId
  let manifesto = `id:${id};`
  if (xRequestId) manifesto += `request-id:${xRequestId};`
  manifesto += `ts:${ts};`

  const esperado = createHmac('sha256', segredo).update(manifesto).digest('hex')
  const a = Buffer.from(esperado)
  const b = Buffer.from(v1)
  return a.length === b.length && timingSafeEqual(a, b)
}
