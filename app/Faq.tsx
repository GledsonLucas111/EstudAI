import { Plus } from 'lucide-react'
import { formatarPreco, produtoPadrao } from './lib/products'
const perguntas = [
  ['Para quem é a EstudAI?', 'Para quem estuda para concursos da área militar e busca organizar as matérias, praticar questões e revisar o conteúdo.'],
  ['O que vou encontrar na plataforma?', 'Plano de estudos, exercícios por assunto e revisão dirigida. Experimente as abas da prévia acima para conhecer a proposta.'],
  ['Quanto custa o acesso?', `O acesso custa ${formatarPreco(produtoPadrao.preco)}. Você paga por Pix, cartão ou boleto no ambiente seguro do Mercado Pago.`],
  ['Como recebo meu acesso?', 'Depois que o pagamento é aprovado, enviamos um e-mail com o link para criar seu acesso. No Pix e no cartão isso costuma levar poucos minutos; no boleto, depende da compensação.'],
]

export default function Faq() {
  return (
    <section id="duvidas" className="wrap blockSection grid items-start gap-8 md:grid-cols-2">
      <div>
        <p className="kicker"><i /> SOBRE O ACESSO</p>
        <h2>Dúvidas frequentes</h2>
      </div>
      <div className="border-t border-[#b9c2b4]">
        {perguntas.map(([pergunta, resposta]) => (
          <details key={pergunta} className="group border-b border-[#b9c2b4]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-5 text-lg font-bold [&::-webkit-details-marker]:hidden">
              {pergunta}
              <span aria-hidden="true" className="text-xl text-[#52713a] group-open:rotate-45"><Plus size={19}/></span>
            </summary>
            <p className="muted pb-5 leading-relaxed">{resposta}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
