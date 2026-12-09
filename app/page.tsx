'use client'
import Link from 'next/link'
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, BookOpen, Calculator, CalendarDays, ClipboardPenLine, Landmark, Monitor, RotateCcw, ShieldCheck } from 'lucide-react'
import Faq from './Faq'
import SocialLinks from './SocialLinks'
import {useState} from 'react'
import { formatarPreco, produtoPadrao } from './lib/products'

const subjects = {
  'Matemática': Calculator,
  'Língua Portuguesa': BookOpen,
  'História do Brasil': Landmark,
}

function SubjectIcon({ name }: { name: keyof typeof subjects }) {
  const Icon = subjects[name]
  return <Icon size={20} aria-hidden="true" />
}

const modules = [
  {icon:CalendarDays, title:'Plano de estudos', description:'Distribua as disciplinas ao longo da semana e saiba o que estudar em cada sessão.', tab:'Planejar', heading:'Seu plano de hoje', rows:['Matemática','Língua Portuguesa','História do Brasil'], info:['Revisão de frações','Interpretação de texto','Período regencial'], values:['30 min','45 min','25 min']},
  {icon:ClipboardPenLine, title:'Prática por assunto', description:'Escolha uma matéria e exercite o conteúdo que acabou de revisar.', tab:'Praticar', heading:'Treino por disciplina', rows:['Matemática','Língua Portuguesa','História do Brasil'], info:['Razão e proporção','Concordância verbal','Brasil Império'],values:['8 questões','6 questões','5 questões']},
  {icon:RotateCcw, title:'Revisão dirigida', description:'Retome os assuntos que exigem mais atenção antes de avançar no conteúdo.', tab:'Revisar', heading:'Próximas revisões', rows:['Língua Portuguesa','História do Brasil','Matemática'], info:['Pontuação','Primeira República','Porcentagem'],values:['Hoje','Amanhã','Sexta']}
] as const
function Logo(){return <span className="logo"><span aria-hidden="true" className="mark"><ShieldCheck size={22}/></span>estud<span>AI</span></span>}
export default function Home(){
 const [active,setActive]=useState(0)
 const m=modules[active]
 return <main><header><div className="wrap flex items-center justify-between"><a href="#" aria-label="EstudAI, início"><Logo/></a><nav className="hidden sm:flex gap-8"><a href="#plataforma">Plataforma</a><a href="#acesso">Acesso</a><a href="#duvidas">Dúvidas</a></nav><div className="flex flex-wrap items-center justify-end gap-3"><Link className="underline underline-offset-4" href="/entrar">Já sou aluno</Link><Link className="outlineBtn hidden sm:inline-block" href="/checkout">Comprar acesso <ArrowUpRight size={16} className="inline" aria-hidden="true"/></Link></div></div></header>
 <section className="hero"><div className="wrap heroGrid"><div><p className="kicker"><i/> CONCURSOS MILITARES</p><h1>Sua preparação<br/>começa <em>aqui.</em></h1><p className="lead">Do plano semanal à revisão antes da prova. Conheça a EstudAI, a plataforma para quem estuda para concursos militares.</p><a className="primary" href="#plataforma">Explorar a plataforma <ArrowDown size={18} aria-hidden="true"/></a></div>
 <div className="preview"><div className="topline"><span>ESTUDAI / PRÉVIA</span><Monitor size={15} aria-hidden="true"/></div><div className="screen"><div className="flex gap-2 flex-wrap">{modules.map((item,i)=><button key={item.tab} aria-pressed={i===active} onClick={()=>setActive(i)}>{item.tab}</button>)}</div><h2>{m.heading}</h2><div key={active} className="previewRows grid gap-3">{m.rows.map((row,i)=><div className="row" key={row}><span className="subject"><SubjectIcon name={row}/></span><div><strong>{row}</strong><small>{m.info[i]}</small></div><span className="duration">{m.values[i]}</span></div>)}</div></div><div className="caption"><span className="statusDot" aria-hidden="true"/> Prévia interativa · Experimente as abas</div></div>
 </div></section>
 <section id="plataforma" className="wrap blockSection"><p className="kicker"><i/> A PLATAFORMA</p><h2>Uma rotina de estudos com direção.</h2><p className="muted">Conheça os recursos da EstudAI.</p><div className="cards">{modules.map((item,i)=><article key={item.title}><span className="symbol" aria-hidden="true"><item.icon size={24}/></span><h3>{item.title}</h3><p>{item.description}</p></article>)}</div></section>
 <section id="acesso" className="wrap offer"><div><p className="kicker"><i/> ACESSO À ESTUDAI</p><h2>Quanto custa?</h2><p>Pague uma vez por Pix, cartão ou boleto. Depois da confirmação, você recebe por e-mail o link para criar seu acesso.</p></div><div className="price"><small>Valor de acesso</small><strong>{formatarPreco(produtoPadrao.preco)}</strong><Link href="/checkout" className="primary !mt-3 !bg-[#16261b] !text-white">Comprar acesso <ArrowRight size={17} aria-hidden="true"/></Link></div></section><Faq/>
 <footer className="bg-[#101b15] text-[#f4f5ee]">
   <div className="wrap flex flex-col gap-7 sm:flex-row sm:items-center sm:justify-between">
     <Logo/><SocialLinks/><a href="#">Voltar ao início <ArrowUp size={16} className="inline" aria-hidden="true"/></a>
   </div>
 </footer></main>
}
