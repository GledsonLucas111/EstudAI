import { SiInstagram, SiYoutube, SiTiktok } from '@icons-pack/react-simple-icons'
import { Mail, MessageCircle } from 'lucide-react'

// Configure os valores no arquivo .env.local (NEXT_PUBLIC_SUPORTE_WHATSAPP,
// NEXT_PUBLIC_SUPORTE_EMAIL, NEXT_PUBLIC_SOCIAL_INSTAGRAM, etc.)
const whatsappNumero = (process.env.NEXT_PUBLIC_SUPORTE_WHATSAPP ?? '').replace(/\D/g, '')
const whatsappMensagem =
  process.env.NEXT_PUBLIC_SUPORTE_WHATSAPP_MENSAGEM ??
  'Olá! Preciso de ajuda com a plataforma EstudAI.'
const whatsappUrl = whatsappNumero
  ? `https://wa.me/${whatsappNumero}?text=${encodeURIComponent(whatsappMensagem)}`
  : ''

const emailContato = (process.env.NEXT_PUBLIC_SUPORTE_EMAIL ?? '').trim()
const emailUrl = emailContato ? `mailto:${emailContato}` : ''

const redesSociais = [
  { icon: SiInstagram, nome: 'Instagram', url: process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM ?? '' },
  { icon: SiYoutube, nome: 'YouTube', url: process.env.NEXT_PUBLIC_SOCIAL_YOUTUBE ?? '' },
  { icon: SiTiktok, nome: 'TikTok', url: process.env.NEXT_PUBLIC_SOCIAL_TIKTOK ?? '' },
]

export default function SocialLinks() {
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:gap-10">
      <div>
        <h2 className="mb-2 text-sm font-bold">Contato</h2>
        <ul className="flex flex-wrap gap-4 text-sm text-[#ced6c9]">
          <li className="flex items-center gap-2">
            <MessageCircle size={16} aria-hidden="true" />
            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                WhatsApp
              </a>
            ) : (
              <span title="Defina NEXT_PUBLIC_SUPORTE_WHATSAPP no .env.local">WhatsApp</span>
            )}
          </li>
          <li className="flex items-center gap-2">
            <Mail size={16} aria-hidden="true" />
            {emailUrl ? (
              <a href={emailUrl} className="underline">
                {emailContato}
              </a>
            ) : (
              <span title="Defina NEXT_PUBLIC_SUPORTE_EMAIL no .env.local">E-mail</span>
            )}
          </li>
        </ul>
      </div>

      <div>
        <h2 className="mb-2 text-sm font-bold">Redes sociais</h2>
        <ul className="flex flex-wrap gap-4 text-sm text-[#ced6c9]">
          {redesSociais.map(({ nome, url, icon: Icon }) => (
            <li key={nome} className="flex items-center gap-2">
              <Icon size={16} aria-hidden="true" />
              {url ? (
                <a href={url} target="_blank" rel="noopener noreferrer" className="underline">
                  {nome}
                </a>
              ) : (
                <span>{nome}</span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
