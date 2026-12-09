import type { MetadadosAluno } from '../app/lib/acesso'

declare global {
  interface UserPublicMetadata extends MetadadosAluno {}
}

export {}
