import { Camera, Columns2, ChevronUp, Eye, Focus, Layers, Scan, ShoppingBag } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { CameraView, ProductView } from '../../types/product.ts'

const VIEWS = [
  { id: 'hero', label: 'Overview', icon: Scan },
  { id: 'front', label: 'Front', icon: Camera },
  { id: 'side', label: 'Side', icon: Layers },
  { id: 'interior', label: 'Interior', icon: Eye },
  { id: 'detail', label: 'Detail', icon: Focus },
] as const

interface Props {
  value: CameraView
  comparing: boolean
  onCompare: () => void
  view: ProductView
  onChange: (view: CameraView) => void
  onView: (view: ProductView) => void
  onExpandedChange: (expanded: boolean) => void
}

export function ViewerCameraMenu({ value, view, comparing, onCompare, onChange, onView, onExpandedChange }: Props) {
  const [expanded, setExpanded] = useState(false)
  const panelId = useId()
  const panelRef = useRef<HTMLElement>(null)
  const dockRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const current = VIEWS.find((item) => item.id === value) ?? VIEWS[0]
  const CurrentIcon = current.icon

  useEffect(() => { onExpandedChange(expanded) }, [expanded, onExpandedChange])

  useEffect(() => {
    if (!expanded) return
    panelRef.current?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')?.focus()
    const dismissOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !dockRef.current?.contains(event.target)) setExpanded(false)
    }
    const dismissWithEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setExpanded(false)
      triggerRef.current?.focus()
    }
    document.addEventListener('pointerdown', dismissOutside)
    document.addEventListener('keydown', dismissWithEscape)
    return () => {
      document.removeEventListener('pointerdown', dismissOutside)
      document.removeEventListener('keydown', dismissWithEscape)
    }
  }, [expanded])

  const select = (next: CameraView) => {
    onChange(next)
    setExpanded(false)
    triggerRef.current?.focus()
  }

  return (
    <div className="viewer-dock" ref={dockRef}>
      {expanded ? (
        <section ref={panelRef} className="view-panel" id={panelId} aria-label="Camera views">
          <div className="view-options" role="group" aria-label="Product angles" onKeyDown={(event) => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
            const buttons = Array.from(event.currentTarget.querySelectorAll('button'))
            if (!(event.target instanceof HTMLButtonElement)) return
            const index = buttons.indexOf(event.target)
            if (index < 0) return
            event.preventDefault()
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
              : (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length
            buttons[next]?.focus()
          }}>
            {VIEWS.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" aria-pressed={value === id} onClick={() => select(id)}>
                <Icon size={17} strokeWidth={1.3} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </section>
      ) : null}
      <div className="compact-dock" role="group" aria-label="Product inspection">
        <button ref={triggerRef} type="button" className="view-picker" aria-label={`Camera views: ${current.label}`} aria-expanded={expanded} aria-controls={expanded ? panelId : undefined} onClick={() => setExpanded((open) => !open)}>
          <CurrentIcon size={19} strokeWidth={1.3} aria-hidden="true" />
          <span>{current.label}</span>
          <ChevronUp size={14} className={expanded ? 'dock-chevron is-expanded' : 'dock-chevron'} aria-hidden="true" />
        </button>
        <span className="dock-divider" aria-hidden="true" />
        <button type="button" className="bag-switch" role="switch" aria-label="Closed tote" aria-checked={view === 'closed'} title={view === 'open' ? 'Close tote' : 'Open tote'} onClick={() => onView(view === 'open' ? 'closed' : 'open')}>
          <ShoppingBag size={18} strokeWidth={1.3} aria-hidden="true" />
          <span>{view === 'open' ? 'Open tote' : 'Closed tote'}</span>
          <span className="bag-switch-track" aria-hidden="true"><span /></span>
        </button>
        <span className="dock-divider" aria-hidden="true" />
        <button type="button" className="compare-toggle" aria-label={comparing ? 'Exit comparison' : 'Compare colors'} aria-pressed={comparing} onClick={() => {
          setExpanded(false)
          onCompare()
        }}>
          <Columns2 size={18} strokeWidth={1.3} aria-hidden="true" />
          <span>{comparing ? 'Done' : 'Compare'}</span>
        </button>
      </div>
    </div>
  )
}
