import type { ReactNode } from 'react'

export function FigureHeader({
  name,
  index,
  children,
}: {
  name: string
  index: number
  children?: ReactNode
}) {
  return (
    <div className="figure-header meta">
      <span>
        Fig. {String(index).padStart(2, '0')} — {name}
      </span>
      {children}
    </div>
  )
}
