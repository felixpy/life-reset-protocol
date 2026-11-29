import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { createPortal } from 'react-dom'

export function Sheet({
  title,
  closeLabel,
  onClose,
  children,
  variant,
  badge,
}: {
  title: string
  closeLabel: string
  onClose: () => void
  children: ReactNode
  variant?: 'language' | 'notes'
  badge?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const element = ref.current
    element?.showModal()
    return () => {
      element?.close()
    }
  }, [])

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const outside = (event: MouseEvent) => {
      if (event.target !== element) return
      const { top, right, bottom, left } = element.getBoundingClientRect()
      if (
        event.clientX < left ||
        event.clientX > right ||
        event.clientY < top ||
        event.clientY > bottom
      )
        onClose()
    }
    element.addEventListener('click', outside)
    return () => element.removeEventListener('click', outside)
  }, [onClose])

  return createPortal(
    <dialog
      ref={ref}
      className={`sheet sheet--${variant ?? 'data'}`}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <div className="sheet-grip" />
      <header className="sheet-heading">
        <span className="meta">{title}</span>
        {badge && <span className="meta sheet-badge desktop-only">{badge}</span>}
        <button
          className={`icon-button${badge ? ' mobile-only' : ''}`}
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
        >
          <X size={16} />
        </button>
      </header>
      {children}
    </dialog>,
    document.body,
  )
}
