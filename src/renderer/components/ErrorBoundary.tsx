import { Component, type ErrorInfo, type ReactNode } from 'react'
import { RotateCcw, TriangleAlert as AlertTriangle } from 'lucide-react'
import { translate } from '@/i18n'

interface ErrorBoundaryProps {
  children: ReactNode
  language?: 'en' | 'tr'
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('DevPocket renderer error:', error, info.componentStack)
  }

  private reload = (): void => {
    window.location.reload()
  }

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children

    const language = this.props.language ?? 'en'
    return (
      <div className="flex h-screen items-center justify-center bg-canvas px-6 text-ink">
        <div className="dp-card w-full max-w-lg p-7 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-danger/20 bg-danger/10 text-danger">
            <AlertTriangle size={22} aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-xl font-semibold tracking-[-0.025em]">
            {translate(language, 'error.title')}
          </h1>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
            {translate(language, 'error.desc')}
          </p>
          <button
            type="button"
            onClick={this.reload}
            className="mt-6 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-medium text-on-accent"
          >
            <RotateCcw size={15} />
            {translate(language, 'error.reload')}
          </button>
          {this.state.error && (
            <details className="mt-6 rounded-xl border border-line bg-surface p-3 text-left">
              <summary className="cursor-pointer text-xs font-medium text-muted">
                {translate(language, 'error.details')}
              </summary>
              <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-all font-mono text-[10px] leading-relaxed text-muted">
                {this.state.error.message}
              </pre>
            </details>
          )}
        </div>
      </div>
    )
  }
}
