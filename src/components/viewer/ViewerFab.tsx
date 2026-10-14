import { Maximize2, Minimize2, MoreHorizontal } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'

interface ViewerFabProps {
  fullscreen: boolean
  fullscreenSupported: boolean
  onToggleFullscreen: () => void
  children?: ReactNode
  expanded: boolean
  onExpandedChange: (expanded: boolean) => void
  comparing: boolean
}

export function ViewerFab({ fullscreen, fullscreenSupported, onToggleFullscreen, children, expanded, onExpandedChange, comparing }: ViewerFabProps) {
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!expanded) return
    root.current?.querySelector<HTMLButtonElement>('.tools-extra button:not(:disabled)')?.focus({ preventScroll: true })
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) onExpandedChange(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      onExpandedChange(false)
      trigger.current?.focus()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [expanded, onExpandedChange])
  if (!fullscreenSupported && !children) return null

  return (
    <div ref={root} className="side-tools" role="group" aria-label="Viewer controls" data-expanded={expanded}>
      {children}
      {fullscreenSupported ? (
        <button
          type="button"
          className="fab-icon"
          aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          aria-pressed={fullscreen}
          onClick={onToggleFullscreen}
        >
          {fullscreen ? (
            <Minimize2 size={18} strokeWidth={1.25} aria-hidden="true" />
          ) : (
            <Maximize2 size={18} strokeWidth={1.25} aria-hidden="true" />
          )}
        </button>
      ) : null}
      {comparing ? null : <button ref={trigger} className="fab-icon mobile-tools-toggle" type="button" aria-label="More viewer controls" aria-expanded={expanded} onClick={() => onExpandedChange(!expanded)}><MoreHorizontal size={19} aria-hidden="true" /></button>}
    </div>
  )
}
