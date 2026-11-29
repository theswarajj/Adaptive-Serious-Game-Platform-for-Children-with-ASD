import React from 'react'
import NutmegMascot from './NutmegMascot'

interface ErrorBoundaryProps {
  children: React.ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  errorMessage: string
}

export default class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, errorMessage: '' }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected UI error occurred.',
    }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('SkillSpark ErrorBoundary caught:', error, info)
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F9FC] flex items-center justify-center p-6">
          <div className="duo-card max-w-md w-full p-8 text-center space-y-5 bg-white">
            <NutmegMascot mood="thinking" size="lg" className="mx-auto" />
            <div className="space-y-2">
              <span className="inline-block px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-300">
                Quick Recovery
              </span>
              <h1 className="font-[var(--font-fun)] font-black text-2xl text-slate-900">
                Oops, a tiny hiccup!
              </h1>
              <p className="text-sm text-slate-500 font-medium leading-relaxed">
                Don&apos;t worry—your progress is safe. Let&apos;s jump right back in!
              </p>
              {this.state.errorMessage && (
                <pre className="text-[11px] text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-2.5 overflow-x-auto text-left font-mono">
                  {this.state.errorMessage}
                </pre>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                onClick={this.handleReset}
                className="duo-btn duo-btn-green flex-1 py-3 px-5 text-sm"
              >
                🔄 Try Again
              </button>
              <a
                href="/"
                className="duo-btn duo-btn-white flex-1 py-3 px-5 text-sm no-underline"
              >
                🏠 Home
              </a>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
