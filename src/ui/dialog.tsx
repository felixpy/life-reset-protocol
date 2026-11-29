import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { createPortal } from 'react-dom'

export function Sheet({
  title,
  closeLabel,
  onClose,
  children,
  variant,
}: {
  title: string
  closeLabel: string
  onClose: () => void
  children: ReactNode
  variant?: 'language' | 'notes'
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const element = ref.current
    element?.showModal()
    return () => {
      element?.close()
    }
  }, [])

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
        <button className="icon-button" type="button" onClick={onClose} aria-label={closeLabel}>
          <X size={16} />
        </button>
      </header>
      {children}
    </dialog>,
    document.body,
  )
}
