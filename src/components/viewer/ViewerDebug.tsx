import type { ProductView } from '../../types/product.ts'

interface ViewerDebugProps {
  view: ProductView
  onView: (view: ProductView) => void
  onResetCamera: () => void
}

export function ViewerDebug({ view, onView, onResetCamera }: ViewerDebugProps) {
  return (
    <div className="debug" aria-label="Inspection controls">
      <p className="debug-label">Inspection</p>
      <div className="debug-row">
        <button type="button" aria-pressed={view === 'open'} onClick={() => onView('open')}>
          Open
        </button>
        <button type="button" aria-pressed={view === 'closed'} onClick={() => onView('closed')}>
          Closed
        </button>
        <button type="button" onClick={onResetCamera}>
          Reset camera
        </button>
      </div>
    </div>
  )
}
