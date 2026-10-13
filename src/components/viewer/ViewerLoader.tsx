interface ViewerLoadErrorProps {
  onRetry?: () => void
}

export function ViewerLoadError({ onRetry }: ViewerLoadErrorProps) {
  return (
    <div className="load-error" role="alert">
      <p>Unable to load the 3D product.</p>
      {onRetry ? (
        <button type="button" onClick={onRetry}>
          Retry
        </button>
      ) : null}
    </div>
  )
}

interface ViewerLoaderProps {
  visible: boolean
  progress: number
}

export function ViewerLoader({ visible, progress }: ViewerLoaderProps) {
  const percent = Math.max(0, Math.min(100, Math.round(progress)))
  const waiting = percent === 0

  return (
    <div
      className={visible ? 'loader' : 'loader is-done'}
      aria-hidden={visible ? undefined : true}
      inert={visible ? undefined : true}
    >
      <div className={waiting ? 'loader-panel is-waiting' : 'loader-panel'} aria-live="polite">
        <img className="brand-logo" src="/brand/claugo-logo.webp" alt="" />
        <div className="loader-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label="Loading product">
          <span className="loader-bar" style={{ transform: `scaleX(${waiting ? 0.35 : percent / 100})` }} />
        </div>
        <p className="loader-percent">{percent}%</p>
      </div>
    </div>
  )
}
