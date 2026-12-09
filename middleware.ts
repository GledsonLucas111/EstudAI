import { clerkMiddleware } from '@clerk/nextjs/server'

export default clerkMiddleware(async (auth, req) => {
  if (req.nextUrl.pathname.startsWith('/estudos')) {
    // Fixo no código para não depender de variável de ambiente (evita 404 se
    // NEXT_PUBLIC_CLERK_SIGN_IN_URL apontar para uma página que não existe).
    await auth.protect({ unauthenticatedUrl: new URL('/entrar', req.url).toString() })
  }
})

export const config = {
  matcher: [
    // Ignora arquivos internos do Next e estáticos
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
}
