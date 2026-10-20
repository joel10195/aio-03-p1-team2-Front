import { useEffect, useRef } from 'react'
import '../styles/dialog.css'

export default function Dialog({ open, onClose, title, children, className = '' }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className={`notification-dialog ${className}`}
      aria-label={title}
      onCancel={onClose}
      onClose={onClose}
      onClick={(event) => {
        if (event.target !== ref.current) return
        const bounds = ref.current.getBoundingClientRect()
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        )
          onClose()
      }}
    >
      <div className="notification-dialog-head">
        <h2>{title}</h2>
        <button
          type="button"
          className="notification-close"
          aria-label="창 닫기"
          onClick={onClose}
          autoFocus
        >
          ×
        </button>
      </div>
      {open && children}
    </dialog>
  )
}
