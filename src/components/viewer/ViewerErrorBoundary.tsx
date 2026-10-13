import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ViewerErrorBoundaryProps {
  children: ReactNode
  fallback?: ReactNode
  onError?: (error: Error) => void
}

interface ViewerErrorBoundaryState {
  error: Error | null
}

export class ViewerErrorBoundary extends Component<ViewerErrorBoundaryProps, ViewerErrorBoundaryState> {
  state: ViewerErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ViewerErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error('[claugo] 3D product failed to load', error, info.componentStack)
    }
    this.props.onError?.(error)
  }

  render(): ReactNode {
    if (this.state.error) return this.props.fallback ?? null
    return this.props.children
  }
}
