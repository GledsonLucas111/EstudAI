import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import Topo from '../../Topo'

const mensagens = {
  sucesso: {
    titulo: 'Pagamento recebido',
    texto: 'Enviamos um e-mail com o link para criar seu acesso. Ele pode levar alguns minutos para chegar; confira também a caixa de spam.',
  },
  pendente: {
    titulo: 'Estamos aguardando a confirmação',
    texto: 'Pix e boleto levam um tempo para confirmar. Assim que o pagamento for aprovado, você recebe por e-mail o link para criar seu acesso.',
  },
  falha: {
    titulo: 'O pagamento não foi concluído',
    texto: 'Nenhum valor foi cobrado. Você pode tentar novamente com a mesma ou com outra forma de pagamento.',
  },
} as const

export default async function Retorno({ searchParams }: { searchParams: Promise<{ resultado?: string }> }) {
  const { resultado } = await searchParams
  const chave = resultado === 'sucesso' || resultado === 'pendente' || resultado === 'falha' ? resultado : 'pendente'
  const m = mensagens[chave]

  return (
    <main className="min-h-screen">
      <Topo />
      <section className="wrap py-16">
        <h1 className="!text-5xl">{m.titulo}</h1>
        <p className="muted mt-2 max-w-xl text-lg">{m.texto}</p>
        <div className="mt-8 flex flex-wrap items-center gap-5">
          {chave === 'falha' ? (
            <Link href="/checkout" className="primary !mt-0">Tentar novamente <ArrowRight size={18} aria-hidden="true" /></Link>
          ) : (
            <Link href="/entrar" className="primary !mt-0">Já criei meu acesso <ArrowRight size={18} aria-hidden="true" /></Link>
          )}
          <Link href="/" className="underline underline-offset-4">Voltar ao início</Link>
        </div>
      </section>
    </main>
  )
}
