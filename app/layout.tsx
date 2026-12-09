import '@fontsource-variable/inter/index.css'
import '@fontsource-variable/space-grotesk/index.css'
import './globals.css'
import { ClerkProvider } from '@clerk/nextjs'
import { ptBR } from '@clerk/localizations'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: 'EstudAI | Preparação para concursos militares',
  description: 'Plataforma de estudos para concursos militares: plano semanal, prática por assunto e revisão dirigida.',
}

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <ClerkProvider
      localization={ptBR}
      signInUrl="/entrar"
      signUpUrl="/cadastro"
      signInFallbackRedirectUrl="/estudos"
      signUpFallbackRedirectUrl="/estudos"
      appearance={{ variables: { colorPrimary: '#274c35', borderRadius: '6px' } }}
    >
      <html lang="pt-BR">
        <body>{children}</body>
      </html>
    </ClerkProvider>
  )
}
