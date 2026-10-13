import { Maximize2, Minimize2 } from 'lucide-react'
import type { ReactNode } from 'react'

interface ViewerFabProps {
  fullscreen: boolean
  fullscreenSupported: boolean
  onToggleFullscreen: () => void
  children?: ReactNode
}

export function ViewerFab({ fullscreen, fullscreenSupported, onToggleFullscreen, children }: ViewerFabProps) {
  if (!fullscreenSupported && !children) return null

  return (
    <div className="side-tools" role="group" aria-label="Viewer controls">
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
    </div>
  )
}
