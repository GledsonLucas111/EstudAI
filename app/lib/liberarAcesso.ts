import { clerkClient } from '@clerk/nextjs/server'
import type { MetadadosAluno } from './acesso'
import { urlBase } from './mercadopago'
import type { Produto } from './products'

async function buscarUsuario(email: string) {
  const clerk = await clerkClient()
  const { data } = await clerk.users.getUserList({ emailAddress: [email] })
  // getUserList faz correspondência parcial; confirma o e-mail exato.
  const usuario = data.find((u) =>
    u.emailAddresses.some((e) => e.emailAddress.toLowerCase() === email),
  )
  return { clerk, usuario }
}

/**
 * Chamada quando o pagamento é aprovado.
 * - Aluno novo: Clerk envia um convite por e-mail com o link para criar o acesso.
 * - Aluno que já tem conta: só atualiza o acesso (ex.: renovação).
 * É seguro chamar mais de uma vez para o mesmo pagamento.
 */
export async function liberarAcesso(opts: {
  email: string
  produto: Produto
  pagamentoId: string
}) {
  const email = opts.email.trim().toLowerCase()
  const agora = new Date()
  const publicMetadata: MetadadosAluno = {
    acesso: true,
    produtoId: opts.produto.id,
    pagamentoId: opts.pagamentoId,
    acessoAte: opts.produto.diasDeAcesso
      ? new Date(agora.getTime() + opts.produto.diasDeAcesso * 86_400_000).toISOString()
      : null,
    liberadoEm: agora.toISOString(),
  }

  const { clerk, usuario } = await buscarUsuario(email)

  if (usuario) {
    await clerk.users.updateUserMetadata(usuario.id, { publicMetadata })
    return 'conta-existente' as const
  }

  // Evita e-mails duplicados se o Mercado Pago reenviar a notificação.
  const { data: pendentes } = await clerk.invitations.getInvitationList({
    status: 'pending',
    query: email,
  })
  if (pendentes.some((c) => c.emailAddress.toLowerCase() === email)) {
    return 'convite-ja-enviado' as const
  }

  await clerk.invitations.createInvitation({
    emailAddress: email,
    redirectUrl: `${urlBase()}/cadastro`,
    publicMetadata,
    ignoreExisting: true,
  })
  return 'convite-enviado' as const
}

/** Estorno ou chargeback: remove o acesso, mas só se ele veio desse pagamento. */
export async function revogarAcesso(opts: { email: string; pagamentoId: string }) {
  const email = opts.email.trim().toLowerCase()
  const { clerk, usuario } = await buscarUsuario(email)
  if (!usuario) return 'sem-conta' as const
  const atual = usuario.publicMetadata as MetadadosAluno
  if (atual.pagamentoId !== opts.pagamentoId) return 'ignorado' as const
  await clerk.users.updateUserMetadata(usuario.id, { publicMetadata: { acesso: false } })
  return 'revogado' as const
}
