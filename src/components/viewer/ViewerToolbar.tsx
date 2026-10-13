import { Maximize2, Minimize2 } from 'lucide-react'

interface ViewerToolbarProps {
  isMobile: boolean
  hintsVisible: boolean
  fullscreen: boolean
  fullscreenSupported: boolean
  onToggleFullscreen: () => void
}

export function ViewerToolbar({
  isMobile,
  hintsVisible,
  fullscreen,
  fullscreenSupported,
  onToggleFullscreen,
}: ViewerToolbarProps) {
  return (
    <div className="toolbar">
      {fullscreenSupported ? (
        <button
          type="button"
          className="icon-button"
          aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          aria-pressed={fullscreen}
          onClick={onToggleFullscreen}
        >
          {fullscreen ? <Minimize2 size={18} strokeWidth={1.25} aria-hidden="true" /> : <Maximize2 size={18} strokeWidth={1.25} aria-hidden="true" />}
        </button>
      ) : null}
      <p className={hintsVisible ? 'hints' : 'hints is-hidden'} aria-hidden={hintsVisible ? undefined : true}>
        <span>Drag to rotate</span>
        <span>{isMobile ? 'Pinch to zoom' : 'Scroll to zoom'}</span>
      </p>
    </div>
  )
}
