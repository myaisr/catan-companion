import { useRef, useEffect, type ReactNode } from 'react'
import { Minus, Plus, X } from 'lucide-react'

export function Modal({
  title,
  children,
  close,
}: {
  title: string
  children: ReactNode
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={close}
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="modal-content">
        <div className="flex items-center justify-between mb-4">
          <h2 id="modal-title">{title}</h2>
          <button aria-label="閉じる" className="icon" onClick={close}>
            <X size={21} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function Counter({
  value,
  label,
  change,
  min = 0,
  max = 30,
  disabled = false,
}: {
  value: number
  label: string
  change: (v: number) => void
  min?: number
  max?: number
  disabled?: boolean
}) {
  return (
    <div className="counter">
      <span>{label}</span>
      <button
        className="icon"
        aria-label={label + 'を減らす'}
        disabled={disabled || value <= min}
        onClick={() => change(value - 1)}
      >
        <Minus size={16} />
      </button>
      <b>{value}</b>
      <button
        className="icon"
        aria-label={label + 'を増やす'}
        disabled={disabled || value >= max}
        onClick={() => change(value + 1)}
      >
        <Plus size={16} />
      </button>
    </div>
  )
}

export type Change = (path: string, value: string | number | boolean | object | null) => void
