import type { ReactNode } from 'react'
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from '@ui-sdk/react/dialog'
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@ui-sdk/react/alert-dialog'
import { X } from 'lucide-react'

export function Sheet({
  open = true,
  title,
  closeLabel,
  onClose,
  children,
  variant,
  badge,
}: {
  open?: boolean
  title: string
  closeLabel: string
  onClose: () => void
  children: ReactNode
  variant?: 'language' | 'notes'
  badge?: string
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <DialogBackdrop className={`sheet-backdrop sheet-backdrop--${variant ?? 'data'}`} />
      <DialogContent className={`sheet sheet--${variant ?? 'data'}`}>
        <div className="sheet-grip" />
        <header className="sheet-heading">
          <DialogTitle className="meta">{title}</DialogTitle>
          {badge && <span className="meta sheet-badge desktop-only">{badge}</span>}
          <DialogClose
            className={`icon-button${badge ? ' mobile-only' : ''}`}
            aria-label={closeLabel}
          >
            <X size={16} />
          </DialogClose>
        </header>
        {children}
      </DialogContent>
    </Dialog>
  )
}

export function ConfirmDialog({
  open,
  title,
  description,
  cancelLabel,
  confirmLabel,
  destructive = false,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  description: string
  cancelLabel: string
  confirmLabel: string
  destructive?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel()
      }}
    >
      <AlertDialogBackdrop className="confirm-backdrop" />
      <AlertDialogContent className="confirm-dialog">
        <AlertDialogTitle className="confirm-title">{title}</AlertDialogTitle>
        <AlertDialogDescription className="confirm-description">
          {description}
        </AlertDialogDescription>
        <div className="confirm-actions">
          <AlertDialogClose className="pill pill--outline small confirm-cancel">
            {cancelLabel}
          </AlertDialogClose>
          <AlertDialogClose
            className={`pill small ${destructive ? 'pill--signal' : ''}`}
            action={onConfirm}
          >
            {confirmLabel}
          </AlertDialogClose>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
