import Link from 'next/link'
import type { ReactNode } from 'react'

export default function Topo({ children }: { children?: ReactNode }) {
  return (
    <header>
      <div className="wrap flex items-center justify-between">
        <Link href="/" className="logo" aria-label="EstudAI, início">estud<span>AI</span></Link>
        <div className="flex items-center gap-4">{children}</div>
      </div>
    </header>
  )
}
