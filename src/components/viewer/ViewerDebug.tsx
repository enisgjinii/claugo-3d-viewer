import { RotateCcw } from 'lucide-react'
import type { ProductView } from '../../types/product.ts'

interface ViewerDebugProps {
  view: ProductView
  onView: (view: ProductView) => void
  onResetCamera: () => void
}

const iconProps = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

function OpenToteIcon() {
  return (
    <svg {...iconProps}>
      <path d="M8.4 8.2V6.4a1.35 1.35 0 0 1 2.7 0v1.8" />
      <path d="M12.9 8.2V6.4a1.35 1.35 0 0 1 2.7 0v1.8" />
      <ellipse cx="12" cy="10.4" rx="6.8" ry="2" />
      <path d="M5.4 10.8 8.1 19.6h7.8l2.7-8.8" />
    </svg>
  )
}

function ClosedToteIcon() {
  return (
    <svg {...iconProps}>
      <path d="M8.4 10V7.8a1.35 1.35 0 0 1 2.7 0V10" />
      <path d="M12.9 10V7.8a1.35 1.35 0 0 1 2.7 0V10" />
      <path d="M5.2 10h13.6L16.2 19.6H7.8L5.2 10z" />
    </svg>
  )
}

export function ViewerDebug({ view, onView, onResetCamera }: ViewerDebugProps) {
  return (
    <>
      <button type="button" className="fab-icon" aria-label="Open tote" aria-pressed={view === 'open'} onClick={() => onView('open')}>
        <OpenToteIcon />
      </button>
      <button type="button" className="fab-icon" aria-label="Closed tote" aria-pressed={view === 'closed'} onClick={() => onView('closed')}>
        <ClosedToteIcon />
      </button>
      <button type="button" className="fab-icon" aria-label="Reset camera" onClick={onResetCamera}>
        <RotateCcw size={18} strokeWidth={1.5} aria-hidden="true" />
      </button>
    </>
  )
}
